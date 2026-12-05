import type { ClientConnectionRpc } from '@deepseek-ai/dsh-client-connection/client'

/** The same absolute scale is used for both bounds and the running indicator. */
const MIN_AGENTS = 0
const MAX_AGENTS = 8

interface Bounds {
  lower: number
  upper: number
}

interface ParallelismSnapshot extends Bounds {
  enabled: boolean
  restrictWrites: boolean
  running: number
}

type Update = Partial<
  Bounds & Pick<ParallelismSnapshot, 'enabled' | 'restrictWrites'>
>

type Reading =
  | { status: 'ready'; value: ParallelismSnapshot }
  | { status: 'unavailable'; retry: boolean }

interface ParallelismBridge {
  read: (signal: AbortSignal) => Promise<Reading>
  update: (patch: Update, signal: AbortSignal) => Promise<Reading>
}

/** Decode the owner-only bridge result without trusting untyped wire values. */
function isSnapshot(value: unknown): value is ParallelismSnapshot {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const { lower, upper, running, enabled, restrictWrites } = value as Partial<
    Record<keyof ParallelismSnapshot, unknown>
  >
  return (
    typeof enabled === 'boolean'
    && typeof restrictWrites === 'boolean'
    && typeof lower === 'number'
    && Number.isInteger(lower)
    && lower >= MIN_AGENTS
    && typeof upper === 'number'
    && Number.isInteger(upper)
    && upper >= lower
    && upper <= MAX_AGENTS
    && typeof running === 'number'
    && Number.isSafeInteger(running)
    && running >= MIN_AGENTS
  )
}

/**
 * Bind commands to one retained slot Session; never substitute a
 * selected/global Session.
 */
function createParallelismBridge(
  rpc: ClientConnectionRpc,
  sessionId: string,
  isAvailable: () => boolean,
): ParallelismBridge {
  async function callParallelismEndpoint(
    endpoint: string,
    patch: Update,
    signal: AbortSignal,
  ): Promise<Reading> {
    try {
      if (signal.aborted || !isAvailable()) {
        return { status: 'unavailable', retry: false }
      }
      const result = await rpc.call(
        '/api',
        `auto-team/${endpoint}`,
        { ...patch, sessionId },
        signal,
      )
      if (result.ok) {
        if (isSnapshot(result.value)) {
          return { status: 'ready', value: result.value }
        }
        return { status: 'unavailable', retry: false }
      }
      // Inactive roots can be materialized by DSH later; a denial should not be retried.
      return {
        status: 'unavailable',
        retry:
          result.error.code === 'auto-team/session-unavailable'
          || result.error.code === 'gateway/internal',
      }
    } catch {
      return { status: 'unavailable', retry: !signal.aborted }
    }
  }
  return {
    read: async (signal) => {
      const reading = await callParallelismEndpoint(
        'parallelism/get',
        {},
        signal,
      )
      return reading
    },
    update: async (patch, signal) => {
      const reading = await callParallelismEndpoint(
        'parallelism/update',
        patch,
        signal,
      )
      return reading
    },
  }
}

export {
  MAX_AGENTS,
  MIN_AGENTS,
  createParallelismBridge,
  type Bounds,
  type ParallelismBridge,
  type Reading,
  type Update,
}
