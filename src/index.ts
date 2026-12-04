import type { Context } from '@deepseek-ai/cordis'
import Schema from '@deepseek-ai/schemastery'

import { installExecution } from './execution.ts'
import { installParallelism } from './parallelism.ts'

/** Existing Cordis row identity. */
const name = 'auto-team'

/** Services supplied by the native DSH profile, never started by this plugin. */
const inject = [
  'agentTeams',
  'agents',
  'goals',
  'subagents',
  'systemPrompt',
  'tools',
  'sessionProjections',
  'workingDirectory',
  'fs',
]

interface PluginConfig {
  /** Diagnostic written when the execution rules are registered. */
  message: string
}

const Config: Schema<PluginConfig> = Schema.object({
  message: Schema.string().default('auto-team loaded'),
})

/**
 * Install fiber-owned execution rules without changing native team or goal
 * state.
 */
function apply(ctx: Context, config: PluginConfig): void {
  const restrictWrites = installParallelism(ctx)
  installExecution(ctx, restrictWrites)
  ctx.logger.info(config.message)
}

export { apply, Config, inject, name, type PluginConfig }
