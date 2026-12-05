import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

import { createSettingsStore } from '#src/parallelism-storage'

describe('parallelism settings storage', () => {
  it('restores settings for the same session ID without sharing them with a fork', () => {
    expect.hasAssertions()
    const directory = mkdtempSync(path.join(tmpdir(), 'auto-team-settings-'))
    const defaults = {
      enabled: false,
      restrictWrites: true,
      lower: 0,
      upper: 8,
    }
    const saved = { enabled: true, restrictWrites: false, lower: 1, upper: 7 }
    const parse = (value: unknown): typeof saved | undefined =>
      new Map([[JSON.stringify(saved), saved]]).get(JSON.stringify(value))
    try {
      const before = createSettingsStore(directory, defaults, parse)
      before.set({ id: 'root', session: {} }, saved)
      const after = createSettingsStore(directory, defaults, parse)
      expect(after.get({ id: 'root', session: {} })).toStrictEqual(saved)
      expect(after.get({ id: 'fork', session: {} })).toStrictEqual(defaults)
    } finally {
      rmSync(directory, { recursive: true, force: true })
    }
  })
})
