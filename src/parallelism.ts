import type { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import type { ConnectionRpcResult } from '@deepseek-ai/dsh-client-connection'
import { createUserMessage } from '@deepseek-ai/dsh-llm/message'

import { createSettingsStore, getAutoTeamSettingsDirectory } from './storage.ts'

declare module '@deepseek-ai/dsh-llm/message' {
  interface MessageSourceMap {
    'auto-team': { readonly kind: 'auto-team' }
  }
}

type ParallelismSettings = Readonly<{
  enabled: boolean
  restrictWrites: boolean
  lower: number
  upper: number
}>
type ParallelismSnapshot = ParallelismSettings & { readonly running: number }

const minParallelism = 0
const maxParallelism = 8
const defaults: ParallelismSettings = {
  enabled: false,
  restrictWrites: false,
  lower: minParallelism,
  upper: maxParallelism,
}

function getSubagentRoot(ctx: Context, agent: Agent): Agent | undefined {
  try {
    return ctx.subagents.rootOf(agent)
  } catch {
    // A detached or stale Agent cannot select a root or count toward its activity.
    return undefined
  }
}

function countRunningSubagents(ctx: Context, root: Agent): number {
  let running = 0
  for (const member of ctx.agents.list()) {
    if (
      member !== root
      && member.status === 'running'
      && getSubagentRoot(ctx, member) === root
    ) {
      running += 1
    }
  }
  return running
}

function buildParallelismAdvisory(
  ctx: Context,
  root: Agent,
  settings: ParallelismSettings,
): string {
  if (
    !settings.enabled
    || getSubagentRoot(ctx, root) !== root
    || !ctx.agentTeams.isEnabled(root)
  ) {
    return ''
  }
  const goal = ctx.goals.get(root)
  if (goal?.phase !== 'active' || goal.activation !== 'armed') {
    return ''
  }
  const running = countRunningSubagents(ctx, root)
  if (running < settings.lower) {
    return [
      `Auto Team parallelism: ${running} local subagents are running.`,
      'If independent work can be split safely, consider delegating it to additional local subagents',
      'through the native team workflow, within host limits and approvals. Do not force parallelism.',
    ].join(' ')
  }
  if (running > settings.upper) {
    return [
      `Auto Team parallelism: ${running} local subagents are running.`,
      'Let active work continue; do not stop, rush, or archive active tasks.',
      'Review only already completed worktrees and branches for safe cleanup. First verify that no processes use them',
      'and that no uncommitted, untracked, ignored, or unintegrated work would be lost. Retain anything uncertain',
      'and require user authorization and native approvals before any destructive change.',
    ].join(' ')
  }
  return ''
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isBound(value: unknown): value is number {
  return (
    typeof value === 'number'
    && Number.isInteger(value)
    && value >= minParallelism
    && value <= maxParallelism
  )
}

function mergeSettingsUpdate(
  payload: Record<string, unknown>,
  current: ParallelismSettings,
): ParallelismSettings | undefined {
  const {
    enabled = current.enabled,
    restrictWrites = current.restrictWrites,
    lower = current.lower,
    upper = current.upper,
  } = payload
  if (
    typeof enabled !== 'boolean'
    || typeof restrictWrites !== 'boolean'
    || !isBound(lower)
    || !isBound(upper)
    || lower > upper
  ) {
    return undefined
  }
  return { enabled, restrictWrites, lower, upper }
}

function rpcFailure(code: string, message: string): ConnectionRpcResult<never> {
  return { ok: false, error: { code, message, details: {} } }
}

const getEndpoint = 'auto-team/parallelism/get'
const updateEndpoint = 'auto-team/parallelism/update'
const getFields = new Set(['sessionId'])
const updateFields = new Set([
  'sessionId',
  'enabled',
  'restrictWrites',
  'lower',
  'upper',
])

function registerRoutes(
  ctx: Context,
  handleParallelismRequest: (
    endpoint: string,
    payload: unknown,
    signal: AbortSignal,
  ) => ConnectionRpcResult<ParallelismSnapshot>,
): void {
  ctx.inject(['connection'], (web) => {
    for (const endpoint of [getEndpoint, updateEndpoint]) {
      // Exact routes share the native API's origin checks and owner-only admission.
      web.connection.fetch.register({
        path: `/api/${endpoint}`,
        methods: ['POST'],
        requestBody: 'buffered',
        async fetch(request) {
          const body: unknown = await request.json().catch(() => false)
          if (
            !isRecord(body)
            || body.type !== 'client-request'
            || body.method !== endpoint
            || typeof body.rpcId !== 'string'
          ) {
            return new Response('Invalid request', { status: 400 })
          }
          const result = handleParallelismRequest(
            endpoint,
            body.payload,
            request.signal,
          )
          return Response.json({
            type: 'server-response',
            rpcId: body.rpcId,
            result,
          })
        },
      })
    }
  })
}

function parseStoredSettings(data: unknown): ParallelismSettings | undefined {
  if (
    !isRecord(data)
    || typeof data.enabled !== 'boolean'
    || typeof data.restrictWrites !== 'boolean'
    || !isBound(data.lower)
    || !isBound(data.upper)
  ) {
    return undefined
  }
  return mergeSettingsUpdate(data, defaults)
}

const waitTool = 'wait_agent'
const advisoryTools = new Set([waitTool, 'read', 'write', 'edit'])

const waitCheckIntervalMs = 100

function registerToolAdvisories(
  ctx: Context,
  settingsFor: (agent: Agent) => ParallelismSettings,
): void {
  function injectParallelismAdvisory(agent: Agent): boolean {
    const text = buildParallelismAdvisory(ctx, agent, settingsFor(agent))
    if (text === '') {
      return false
    }
    agent.inject(
      createUserMessage({
        source: { kind: 'auto-team' },
        content: [{ type: 'text', text }],
      }),
    )
    return true
  }

  ctx.on('tools/execute', async (exec, proceed) => {
    if (exec.name !== waitTool || exec.agent === undefined) {
      return proceed()
    }
    const { agent, signal } = exec
    if (signal.aborted || getSubagentRoot(ctx, agent) !== agent) {
      return proceed()
    }
    const controller = new AbortController()
    exec.signal = AbortSignal.any([signal, controller.signal])
    const timer = setInterval(() => {
      if (
        !signal.aborted
        && !controller.signal.aborted
        && injectParallelismAdvisory(agent)
      ) {
        controller.abort()
      }
    }, waitCheckIntervalMs)
    try {
      const result = await proceed()
      if (!result.isError && !signal.aborted && !controller.signal.aborted) {
        injectParallelismAdvisory(agent)
      }
      return result
    } finally {
      clearInterval(timer)
      exec.signal = signal
    }
  })

  ctx.on('tools/post-execute', async (exec, result, proceed) => {
    const decision = await proceed()
    const { agent, name, signal } = exec
    if (
      decision.kind === 'accept'
      && !result.isError
      && !signal.aborted
      && agent !== undefined
      && advisoryTools.has(name)
      && name !== waitTool
    ) {
      injectParallelismAdvisory(agent)
    }
    return decision
  })
}
export function installParallelism(ctx: Context): (root: Agent) => boolean {
  const profile: unknown = ctx.get('profileContext')
  const directory = getAutoTeamSettingsDirectory(profile)
  const settings = createSettingsStore(directory, defaults, parseStoredSettings)
  function getSettingsOrDefaults(agent: Agent): ParallelismSettings {
    try {
      return settings.get(agent)
    } catch {
      // Use session defaults if the store cannot be read.
      return defaults
    }
  }
  registerToolAdvisories(ctx, getSettingsOrDefaults)

  const handleParallelismRequest = (
    endpoint: string,
    payload: unknown,
    signal: AbortSignal,
  ): ConnectionRpcResult<ParallelismSnapshot> => {
    if (signal.aborted) {
      return rpcFailure('gateway/cancelled', 'Parallelism request cancelled.')
    }
    const update = endpoint === updateEndpoint
    if (!update && endpoint !== getEndpoint) {
      return rpcFailure('gateway/not-found', 'Unknown parallelism operation.')
    }
    let fields = getFields
    if (update) {
      fields = updateFields
    }
    if (
      !isRecord(payload)
      || typeof payload.sessionId !== 'string'
      || payload.sessionId === ''
      || Object.keys(payload).some((key) => !fields.has(key))
    ) {
      return rpcFailure(
        'gateway/bad-request',
        'Expected an explicit session ID and valid parallelism fields.',
      )
    }

    // Do not redirect a child or cold session to another live root, or materialize it.
    const root = ctx.agents
      .list()
      .find((agent) => agent.id === payload.sessionId)
    if (root === undefined || getSubagentRoot(ctx, root) !== root) {
      return rpcFailure(
        'auto-team/session-unavailable',
        'The requested session is not a live local root.',
      )
    }
    try {
      let next = settings.get(root)
      const running = countRunningSubagents(ctx, root)
      if (!update) {
        return { ok: true, value: { ...next, running } }
      }
      const patch = mergeSettingsUpdate(payload, next)
      if (patch === undefined) {
        return rpcFailure(
          'gateway/bad-request',
          'Expected boolean switches and ordered integer bounds from 0 to 8.',
        )
      }
      if (
        patch.enabled !== next.enabled
        || patch.restrictWrites !== next.restrictWrites
        || patch.lower !== next.lower
        || patch.upper !== next.upper
      ) {
        settings.set(root, patch)
        next = patch
      }
      return { ok: true, value: { ...next, running } }
    } catch {
      return rpcFailure(
        'auto-team/settings-storage',
        'Could not read or save session settings.',
      )
    }
  }

  registerRoutes(ctx, handleParallelismRequest)
  return (root) => getSettingsOrDefaults(root).restrictWrites
}
