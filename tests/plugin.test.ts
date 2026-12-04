import { Context } from '@deepseek-ai/cordis'
import { Loader } from '@deepseek-ai/cordis-plugin-loader'
import { describe, expect, it } from 'vitest'

describe('auto team Loader entry', () => {
  it('loads the function plugin and validates its installation message', async () => {
    expect.hasAssertions()
    const plugin = await import('#src/index')
    const loaded: unknown = new Loader(new Context()).unwrapExports(plugin)
    const { Config: configure } = plugin
    expect(loaded).toBe(plugin)
    expect(plugin.name).toBe('auto-team')
    expect(configure()).toStrictEqual({ message: 'auto-team loaded' })
    expect(plugin.apply).toBeTypeOf('function')
  })
})
