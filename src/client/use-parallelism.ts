import { useEffect, useRef, useState } from 'react'

import type { ParallelismBridge, Reading, Update } from './parallelism.ts'

interface ParallelismState {
  reading: Reading | undefined
  saving: boolean
  failed: boolean
  save: (patch: Update) => Promise<boolean>
}

const REFRESH_MS = 1000

function useParallelism(bridge: ParallelismBridge): ParallelismState {
  const [reading, setReading] = useState<Reading>()
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  // React 19 types require an argument for useRef.
  const current = useRef<
    | {
        abort: AbortController
        revision: number
        writing: boolean
      }
    | undefined
    // oxlint-disable-next-line unicorn/no-useless-undefined
  >(undefined)

  useEffect(() => {
    const scope = { abort: new AbortController(), revision: 0, writing: false }
    const { signal } = scope.abort
    current.current = scope
    const poll: { timer?: ReturnType<typeof globalThis.setTimeout> } = {}
    async function refresh(): Promise<void> {
      const { revision } = scope
      if (!scope.writing) {
        const result = await bridge.read(signal)
        if (signal.aborted) {
          return
        }
        if (revision === scope.revision) {
          setReading(result)
          if (result.status === 'unavailable' && !result.retry) {
            return
          }
        }
      }
      poll.timer = globalThis.setTimeout(() => {
        // oxlint-disable-next-line eslint/no-void -- The retry handles its own errors at the RPC boundary.
        void refresh()
      }, REFRESH_MS)
    }
    // oxlint-disable-next-line eslint/no-void -- The bridge contains transport rejections.
    void refresh()
    return (): void => {
      scope.abort.abort()
      globalThis.clearTimeout(poll.timer)
      current.current = undefined
    }
  }, [bridge])

  async function save(patch: Update): Promise<boolean> {
    const scope = current.current
    if (scope === undefined || scope.writing) {
      return false
    }
    scope.writing = true
    scope.revision += 1 // A poll begun before the write must never overwrite it.
    setSaving(true)
    setFailed(false)
    const result = await bridge.update(patch, scope.abort.signal)
    if (scope.abort.signal.aborted) {
      return false
    }
    scope.writing = false
    setSaving(false)
    if (result.status === 'ready') {
      setReading(result)
      return true
    }
    if (!result.retry) {
      setReading(result)
    }
    setFailed(true)
    return false
  }

  return { reading, saving, failed, save }
}

export { useParallelism, type ParallelismState }
