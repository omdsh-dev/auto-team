import type { UserMessage } from '@deepseek-ai/dsh-llm/message'
import { describe, expect, it } from 'vitest'

import { createTurnStopReminder } from '#src/parallelism-lifecycle'

describe('turn stop reminder', () => {
  it('reminds a lead once per turn only when eligible with no pending input', () => {
    expect.hasAssertions()
    const messages: UserMessage[] = []
    const nextStep: unknown[] = []
    const nextTurn: unknown[] = []
    const agent = {
      inbox: { nextStep, nextTurn },
      steer: (message: UserMessage): void => {
        messages.push(message)
      },
    }
    let eligible = false
    const remind = createTurnStopReminder(() => eligible)
    const { signal } = new AbortController()
    const event = { agent, turn: 1, signal }
    remind(event)
    eligible = true
    remind({ ...event, signal: AbortSignal.abort() })
    nextStep.push({})
    remind(event)
    nextStep.pop()
    nextTurn.push({})
    remind(event)
    nextTurn.pop()
    expect(messages).toHaveLength(0)
    remind(event)
    remind(event)
    expect(messages).toHaveLength(1)
    expect(JSON.stringify(messages[0]?.content)).toContain('wait_agent')
    remind({ ...event, turn: 2 })
    expect(messages).toHaveLength(2)
  })
})
