import type { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import type { TeamService } from '@deepseek-ai/dsh-agent-team'
import type { WorktreeCreation } from '@deepseek-ai/dsh-experimental-worktree'
import type { GoalView } from '@deepseek-ai/dsh-goal'
import type { SessionProjectionRegistry } from '@deepseek-ai/dsh-session-projection'
import type { SubagentRuntime } from '@deepseek-ai/dsh-subagent'
import type {
  ToolExecution,
  ToolExecutionFailure,
  ToolExecutionResult,
} from '@deepseek-ai/dsh-tools'
import type { WorkingDirectoryService } from '@deepseek-ai/dsh-working-directory'

import {
  absoluteFilePath,
  getInstructionFilePath,
  getToolFilePath,
  isPathInsideWorktree,
  resolvesToInstruction,
} from './worktree-path.ts'

const leadDenied =
  'Auto Team: Lead coordinates, reviews, and integrates. Delegate implementation to local execution agents.'
const worktreeRequired =
  'Auto Team: use the official Worktree tool in this agent session to create and enter its own worktree before writing. If unavailable, stop writes and ask the Lead to check the profile or arrange a separate workspace.'
const pathDenied =
  'Auto Team: write or edit an absolute file_path inside this session’s verified worktree; do not write to the Git worktree marker.'
const instructionGuidance =
  'The current workspace’s root AGENTS.md and .agents/ guidance files are exempt from Auto Team’s write checks; .agents/worktrees/ is not. Native permissions still apply.'
const stateChanged =
  'Auto Team: the execution or worktree state changed before this write. Recheck the current team, goal, and worktree before retrying.'

type OwnedCheckout = WorktreeCreation['worktree']

type ExecutionHost = Context & {
  readonly agentTeams: TeamService
  readonly sessionProjections: SessionProjectionRegistry
  readonly subagents: SubagentRuntime
  readonly workingDirectory: WorkingDirectoryService
}

interface Execution {
  readonly root: Agent
  readonly goal: GoalView
  readonly role: 'lead' | 'worker'
}

function getActiveTeamExecution(
  ctx: ExecutionHost,
  agent: Agent | undefined,
): Execution | undefined {
  if (agent === undefined) {
    return undefined
  }
  try {
    const root = ctx.subagents.rootOf(agent)
    if (!ctx.agentTeams.isEnabled(root)) {
      return undefined
    }
    const goal = ctx.goals.get(root)
    if (goal?.phase !== 'active' || goal.activation !== 'armed') {
      return undefined
    }
    if (root === agent) {
      return { root, goal, role: 'lead' }
    }
    return { root, goal, role: 'worker' }
  } catch {
    // A stale Agent or unreadable native state cannot opt a session into our rules.
    return undefined
  }
}

function getCurrentOwnedWorktree(
  ctx: ExecutionHost,
  { session }: Agent,
): OwnedCheckout | undefined {
  try {
    const cwd = ctx.workingDirectory.get(session)
    const snapshot = ctx.sessionProjections.getProjections(session, [
      'worktree',
    ])
    if ('error' in snapshot) {
      return undefined
    }
    const { worktree = [] } = snapshot.values
    const matches = worktree.filter(
      (entry) => entry.owned && entry.worktree.path === cwd,
    )
    if (matches.length === 1) {
      return matches[0]?.worktree
    }
  } catch {
    // An active worker without verifiable ownership must not write.
  }
  return undefined
}

function describeWorktreeSetup(ctx: ExecutionHost, agent: Agent): string {
  if (getCurrentOwnedWorktree(ctx, agent) !== undefined) {
    return 'Use your current owned worktree.'
  }
  if (ctx.tools.get('create_worktree', agent) !== undefined) {
    return 'Use create_worktree in your own session with a unique branch name and the agreed local base commit.'
  }
  if (ctx.tools.get('enter_worktree', agent) !== undefined) {
    return 'Use enter_worktree in your own session with a unique name and an explicit local from commit; do not enter an existing checkout.'
  }
  return 'The official worktree tool is unavailable. Stop before writing implementation files and tell the Lead.'
}

type RestrictWrites = (root: Agent) => boolean

function buildExecutionGuidance(
  ctx: ExecutionHost,
  agent: Agent | undefined,
  restrictWrites: RestrictWrites,
): string {
  const execution = getActiveTeamExecution(ctx, agent)
  if (execution === undefined || agent === undefined) {
    return ''
  }
  const condition =
    'Auto Team applies only while the root session has native Agent Teams enabled and a live, active goal.'
  if (!restrictWrites(execution.root)) {
    const nativeOnly =
      'Auto Team write restrictions are off; native permissions still apply.'
    if (execution.role === 'lead') {
      return `${condition} Coordinate independent tasks, review results, and integrate only as authorized. ${nativeOnly}`
    }
    return `Coordinate changes with the Lead, avoid overwriting other agents’ work, and report results through native team communication. ${nativeOnly}`
  }
  if (execution.role === 'lead') {
    return `${condition} As Lead, assign independent tasks to local execution agents with separate worktrees, a base commit, and acceptance criteria. Coordinate, review their diffs and tests, and integrate only as authorized; do not implement changes yourself or bypass write restrictions with other tools. Do not force parallelism for inseparable work. ${instructionGuidance}`
  }
  return [
    condition,
    describeWorktreeSetup(ctx, agent),
    instructionGuidance,
    'Implement and verify only in your own worktree, using absolute file paths; do not bypass write restrictions with shell or other tools. Report the branch, changes, test results, and unresolved issues to the Lead using native team communication.',
  ].join(' ')
}

function isWriteOrEditTool(name: string): boolean {
  return name === 'write' || name === 'edit'
}

function writeFailure(reason: string): ToolExecutionFailure {
  return {
    isError: true,
    content: [{ type: 'text', text: reason }],
    error: { message: reason },
  }
}

function getSessionCwd(ctx: ExecutionHost, agent: Agent): string | undefined {
  try {
    return ctx.workingDirectory.get(agent.session)
  } catch {
    return undefined
  }
}

function getWriteGuardDenial(
  ctx: ExecutionHost,
  {
    name,
    agent,
    arguments: args,
  }: Pick<ToolExecution, 'name' | 'agent' | 'arguments'>,
  restrictWrites: RestrictWrites,
): string | undefined {
  if (!isWriteOrEditTool(name) || agent === undefined) {
    return undefined
  }
  const cwd = getSessionCwd(ctx, agent)
  if (
    cwd !== undefined
    && getInstructionFilePath(cwd, getToolFilePath(args)) !== undefined
  ) {
    return undefined // The dispatch listener still verifies the resolved path.
  }
  const execution = getActiveTeamExecution(ctx, agent)
  if (execution === undefined || !restrictWrites(execution.root)) {
    return undefined
  }
  if (execution.role === 'lead') {
    return leadDenied
  }
  if (getCurrentOwnedWorktree(ctx, agent) === undefined) {
    return worktreeRequired
  }
  return undefined
}

async function verifyInstructionWriteCwd(
  ctx: ExecutionHost,
  { agent, arguments: args }: { agent: Agent; arguments: unknown },
  signal: AbortSignal,
): Promise<string | undefined> {
  const cwd = getSessionCwd(ctx, agent)
  const rawPath = getToolFilePath(args)
  if (cwd === undefined || rawPath === undefined) {
    return undefined
  }
  const candidate = getInstructionFilePath(cwd, rawPath)
  if (
    candidate !== undefined
    && (await resolvesToInstruction(
      ctx.fs,
      { rawPath, candidate },
      { cwd, signal },
    ))
  ) {
    return cwd
  }
  return undefined
}

function matchesExecutionSnapshot(
  previous: Execution,
  current: Execution | undefined,
): boolean {
  return (
    current?.root === previous.root
    && current.goal.id === previous.goal.id
    && current.goal.revision === previous.goal.revision
  )
}

function matchesWorktreeSnapshot(
  previous: OwnedCheckout,
  current: OwnedCheckout | undefined,
): boolean {
  return (
    current?.path === previous.path
    && current.branch === previous.branch
    && current.baseCommit === previous.baseCommit
  )
}

/**
 * Share one live execution decision between prompt assembly and the native tool
 * pipeline.
 */
export function installExecution(
  ctx: ExecutionHost,
  restrictWrites: RestrictWrites,
): void {
  const lifetime = new AbortController()
  ctx.effect(() => (): void => {
    lifetime.abort()
  })
  ctx.effect(() =>
    ctx.systemPrompt.section({
      name: 'auto-team:execution',
      order: ctx.systemPrompt.getSectionOrder('TEAM_POLICY'),
      text: ({ agent }) => buildExecutionGuidance(ctx, agent, restrictWrites),
    }),
  )
  ctx.effect(() =>
    ctx.tools.guard((exec) => getWriteGuardDenial(ctx, exec, restrictWrites)),
  )
  ctx.on('tools/execute', async (exec, next): Promise<ToolExecutionResult> => {
    const { agent, name, signal } = exec
    if (!isWriteOrEditTool(name) || agent === undefined || signal.aborted) {
      return next()
    }
    const execution = getActiveTeamExecution(ctx, agent)
    if (execution === undefined || !restrictWrites(execution.root)) {
      return next()
    }
    const checkSignal = AbortSignal.any([signal, lifetime.signal])
    const worktree = getCurrentOwnedWorktree(ctx, agent)
    const instructionCwd = await verifyInstructionWriteCwd(
      ctx,
      { agent, arguments: exec.arguments },
      checkSignal,
    )
    if (signal.aborted) {
      return next()
    }
    if (lifetime.signal.aborted) {
      return writeFailure(stateChanged)
    }
    if (instructionCwd !== undefined) {
      if (getSessionCwd(ctx, agent) !== instructionCwd) {
        return writeFailure(stateChanged)
      }
      return next()
    }
    if (execution.role === 'lead') {
      return writeFailure(leadDenied)
    }
    if (worktree === undefined) {
      return writeFailure(worktreeRequired)
    }
    const file = absoluteFilePath(exec.arguments)
    if (file === undefined) {
      return writeFailure(pathDenied)
    }
    let inside = false
    try {
      inside = await isPathInsideWorktree(ctx.fs, file, {
        cwd: worktree.path,
        signal: checkSignal,
      })
    } catch {
      inside = false
    }
    if (signal.aborted) {
      return next()
    } // Native dispatch owns the cancellation result; it will not run the body.
    if (lifetime.signal.aborted) {
      return writeFailure(stateChanged)
    }
    const current = getActiveTeamExecution(ctx, agent)
    const currentTree = getCurrentOwnedWorktree(ctx, agent)
    if (
      !matchesExecutionSnapshot(execution, current)
      || !restrictWrites(execution.root)
      || !matchesWorktreeSnapshot(worktree, currentTree)
    ) {
      return writeFailure(stateChanged)
    }
    if (!inside) {
      return writeFailure(pathDenied)
    }
    return next()
  })
}
