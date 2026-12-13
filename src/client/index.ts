import type { Context } from '@deepseek-ai/cordis'
import type {
  ISessions,
  SessionSnapshot,
} from '@deepseek-ai/dsh-api-session-controller/client'
import type { ConnectionHandle } from '@deepseek-ai/dsh-client-connection/client'
import type { LocaleRuntime } from '@deepseek-ai/dsh-client-locale/client'
// The slot and the session seat use declaration merging without a runtime import.
/* oxlint-disable import/no-empty-named-blocks, unicorn/require-module-specifiers */
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type { SlotRegistry } from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-session/client'
import type { SessionStandardProps } from '@deepseek-ai/dsh-client-ui-slots/client'

/* oxlint-enable import/no-empty-named-blocks, unicorn/require-module-specifiers */
import type { ParallelismKey } from './locales.ts'
import { LOCALE, en, zh } from './locales.ts'
import { ParallelismPill } from './parallelism-pill.tsx'
import { createParallelismBridge } from './parallelism.ts'

declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface LocaleNamespaceMap {
    'auto-team.parallelism': ParallelismKey
  }
}

/** Browser function-plugin metadata. */
const name = 'auto-team'
const inject = ['connection', 'locale', 'sessions', 'slots']
const HEADER_ORDER = 1000

/** Append a client-owned entry after the native title-adjacent actions. */
function apply(ctx: Context): void {
  const locale: LocaleRuntime = ctx.locale
  const slots: SlotRegistry = ctx.slots
  ctx.effect(
    () => locale.register(LOCALE, { zh, en }),
    'auto-team: parallelism dictionaries',
  )

  // This package also builds a Host entry; its official Context augmentation
  // The same service key has a different face in the Browser composition.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  const connection = ctx.get('connection') as unknown as ConnectionHandle
  // The Browser session controller and Host SessionStore likewise share a key.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  const sessions = ctx.get('sessions') as unknown as ISessions
  const generation = {
    getSnapshot: (): number | undefined =>
      connection.generation.getSnapshot()?.id,
    subscribe: (listener: () => void): (() => void) =>
      connection.generation.subscribe(listener),
  }
  slots.inject('conversation.session.header.actions', () =>
    slots.register(
      {
        name: 'conversation.session.header.actions',
        id: 'auto-team.parallelism',
        order: HEADER_ORDER,
        locale: LOCALE,
        inject: (
          sessionId: SessionStandardProps['sessionId'],
        ): {
          bridge: ReturnType<typeof createParallelismBridge>
          hooks: { generation: typeof generation }
        } => {
          const binding = sessions.binding(sessionId)
          return {
            hooks: { generation },
            bridge: createParallelismBridge(connection.rpc, sessionId, () => {
              if (
                binding === undefined
                || sessions.binding(sessionId) !== binding
              ) {
                return false
              }
              const state: SessionSnapshot = binding.session.getSnapshot()
              return (
                state.openState === 'open'
                && !state.removed
                && state.subagent === null
                && connection.generation.getSnapshot() !== undefined
              )
            }),
          }
        },
      },
      ParallelismPill,
    ),
  )
}

export { apply, inject, name }
