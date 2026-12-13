import type { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import type { UserMessage } from '@deepseek-ai/dsh-llm/message'
import { createUserMessage } from '@deepseek-ai/dsh-llm/message'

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

interface ReminderAgent {
  readonly inbox: {
    readonly nextStep: readonly unknown[]
    readonly nextTurn: readonly unknown[]
  }
  steer: (message: UserMessage) => void
}

interface TurnStop<AgentType> {
  agent: AgentType
  turn: number
  signal: AbortSignal
}

function createTurnStopReminder<AgentType extends ReminderAgent>(
  shouldRemind: (agent: AgentType) => boolean,
): (event: TurnStop<AgentType>) => void {
  // Steering can bring the same turn back to this boundary.
  const remindedTurn = new WeakMap<AgentType, number>()
  return ({ agent, turn, signal }) => {
    if (
      signal.aborted
      || remindedTurn.get(agent) === turn
      || agent.inbox.nextStep.length > 0
      || agent.inbox.nextTurn.length > 0
      || !shouldRemind(agent)
    ) {
      return
    }
    remindedTurn.set(agent, turn)
    agent.steer(
      createUserMessage({
        source: { kind: 'auto-team' },
        content: [
          {
            type: 'text',
            text: 'Local subagents are still working. Continue independent goal tasks if available. Otherwise use wait_agent for their reports and review the results before wrapping up.',
          },
        ],
      }),
    )
  }
}

export { countRunningSubagents, createTurnStopReminder, getSubagentRoot }
