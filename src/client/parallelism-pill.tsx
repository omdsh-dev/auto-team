import type { SessionSnapshot } from '@deepseek-ai/dsh-api-session-controller/client'
import type {
  PropsLocale,
  PropsRuntime,
} from '@deepseek-ai/dsh-client-ui-slots/client'
import type { JSX } from 'react'
import { useEffect, useId, useRef, useState } from 'react'

import type { LOCALE } from './locales.ts'
import type { Bounds, ParallelismBridge } from './parallelism.ts'
import { MAX_AGENTS, MIN_AGENTS } from './parallelism.ts'
import { style } from './style.ts'
import { useAnchoredPopover } from './use-anchored-popover.ts'
import type { ParallelismState } from './use-parallelism.ts'
import { useParallelism } from './use-parallelism.ts'

type Translate = PropsLocale<typeof LOCALE>['t']
type HeaderProps = PropsRuntime<'conversation.session.header.actions'>
  & PropsLocale<typeof LOCALE> & {
    bridge: ParallelismBridge
    useGeneration: (
      select: (id: number | undefined) => number | undefined,
    ) => number | undefined
  }

const PERCENT = 100

function position(value: number): string {
  // Keep the scale at 0–8 even when the exact live count is above 8.
  return `${String((Math.min(value, MAX_AGENTS) / MAX_AGENTS) * PERCENT)}%`
}

function Range({
  bounds,
  running,
  translate,
  saving,
  onChange,
  onCommit,
}: {
  bounds: Bounds
  running: number
  translate: Translate
  saving: boolean
  onChange: (bounds: Bounds) => void
  onCommit: (bounds: Bounds) => void
}): JSX.Element {
  const slider = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = slider.current
    function commit(event: Event): void {
      const input = event.target
      if (!(input instanceof HTMLInputElement)) {
        return
      }
      if (input.dataset.thumb === 'lower') {
        onCommit({
          lower: Math.min(input.valueAsNumber, bounds.upper),
          upper: bounds.upper,
        })
      } else if (input.dataset.thumb === 'upper') {
        onCommit({
          lower: bounds.lower,
          upper: Math.max(input.valueAsNumber, bounds.lower),
        })
      }
    }
    // React onChange previews each input event; native change commits on release or keyboard edits.
    element?.addEventListener('change', commit)
    return (): void => {
      element?.removeEventListener('change', commit)
    }
  }, [bounds.lower, bounds.upper, onCommit])
  return (
    <div role='group' aria-label={translate('range')}>
      <div className='atp-bounds'>
        <span>
          {translate('lower')}: {bounds.lower}
        </span>
        <span>
          {translate('upper')}: {bounds.upper}
        </span>
      </div>
      <div
        ref={slider}
        className='atp-slider'
        data-equal={bounds.lower === bounds.upper}
      >
        <div className='atp-track'>
          <span
            className='atp-selection'
            style={{
              left: position(bounds.lower),
              right: `calc(100% - ${position(bounds.upper)})`,
            }}
          />
          <output
            className='atp-now'
            aria-label={translate('running')}
            style={{ left: position(running) }}
          >
            {running}
          </output>
        </div>
        <input
          type='range'
          min={MIN_AGENTS}
          max={MAX_AGENTS}
          step={1}
          data-thumb='lower'
          aria-label={translate('lower')}
          value={bounds.lower}
          disabled={saving}
          onChange={(event) => {
            onChange({
              lower: Math.min(event.currentTarget.valueAsNumber, bounds.upper),
              upper: bounds.upper,
            })
          }}
        />
        <input
          type='range'
          min={MIN_AGENTS}
          max={MAX_AGENTS}
          step={1}
          data-thumb='upper'
          aria-label={translate('upper')}
          value={bounds.upper}
          disabled={saving}
          onChange={(event) => {
            onChange({
              lower: bounds.lower,
              upper: Math.max(event.currentTarget.valueAsNumber, bounds.lower),
            })
          }}
        />
      </div>
      <div className='atp-scale' aria-hidden='true'>
        <span>{MIN_AGENTS}</span>
        <span>{MAX_AGENTS}</span>
      </div>
    </div>
  )
}

function BranchIcon(): JSX.Element {
  return (
    <svg
      width='14'
      height='14'
      viewBox='0 0 16 16'
      fill='none'
      stroke='currentColor'
      aria-hidden='true'
    >
      <path d='M8 4.5v3.25M3.5 11.5V8h9v3.5' />
      <circle cx='8' cy='3' r='1.5' />
      <circle cx='3.5' cy='13' r='1.5' />
      <circle cx='12.5' cy='13' r='1.5' />
    </svg>
  )
}

function Settings({
  readState,
  translate,
}: {
  readState: ParallelismState
  translate: Translate
}): JSX.Element {
  const { reading, saving, failed, save } = readState
  const [draft, setDraft] = useState<Bounds>()
  if (reading === undefined) {
    return <p role='status'>{translate('loading')}</p>
  }
  if (reading.status !== 'ready') {
    return <p role='status'>{translate('unavailable')}</p>
  }
  const snapshot = reading.value
  async function applyBounds(bounds: Bounds): Promise<void> {
    if (bounds.lower === snapshot.lower && bounds.upper === snapshot.upper) {
      setDraft(undefined)
      return
    }
    await save(bounds)
    setDraft(undefined)
  }
  return (
    <>
      <Range
        bounds={draft ?? snapshot}
        running={snapshot.running}
        translate={translate}
        saving={saving}
        onChange={setDraft}
        onCommit={(bounds) => {
          // oxlint-disable-next-line eslint/no-void -- The hook surfaces bridge failures as state.
          void applyBounds(bounds)
        }}
      />
      <label className='atp-toggle'>
        <input
          type='checkbox'
          role='switch'
          checked={snapshot.enabled}
          disabled={saving}
          onChange={(event) => {
            // oxlint-disable-next-line eslint/no-void -- The hook surfaces bridge failures as state.
            void save({ enabled: event.currentTarget.checked })
          }}
        />
        {translate('toggle')}
      </label>
      <label className='atp-toggle'>
        <input
          type='checkbox'
          role='switch'
          checked={snapshot.restrictWrites}
          disabled={saving}
          onChange={(event) => {
            // oxlint-disable-next-line eslint/no-void -- The hook surfaces bridge failures as state.
            void save({ restrictWrites: event.currentTarget.checked })
          }}
        />
        {translate('restrictWrites')}
      </label>
      <p className='atp-toggle-note'>{translate('restrictWritesNote')}</p>
      {failed && <p role='alert'>{translate('updateFailed')}</p>}
    </>
  )
}

function RootPill({
  bridge,
  translate,
}: {
  bridge: ParallelismBridge
  translate: Translate
}): JSX.Element {
  const state = useParallelism(bridge)
  const { open, panel, trigger } = useAnchoredPopover()
  const popup = useId()
  const title = `${popup}-title`
  const snapshot = state.reading
  return (
    <span className='atp-anchor' data-header-action='auto-team.parallelism'>
      <style>{style}</style>
      <button
        ref={trigger}
        type='button'
        className='atp-pill'
        aria-haspopup='dialog'
        aria-expanded={open}
        aria-controls={popup}
        popoverTarget={popup}
      >
        <BranchIcon />
        <span className='atp-pill-label'>
          {translate('pill')}
          {snapshot?.status === 'ready'
            && ` · ${String(snapshot.value.running)}`}
        </span>
      </button>
      <div
        ref={panel}
        id={popup}
        className='atp-dialog'
        popover='auto'
        role='dialog'
        aria-labelledby={title}
      >
        <div className='atp-body'>
          <h2 id={title} className='atp-title'>
            {translate('title')}
          </h2>
          <p className='atp-description'>{translate('description')}</p>
          {open && <Settings readState={state} translate={translate} />}
        </div>
      </div>
    </span>
  )
}

/**
 * Read and edit only the Session selected by this renderer's session-scoped
 * seat.
 */
function ParallelismPill({
  bridge,
  sessionId,
  t: translate,
  useGeneration,
  useSession,
}: HeaderProps): JSX.Element | undefined {
  const generation = useGeneration((value) => value)
  const available = useSession(
    (state: SessionSnapshot) =>
      state.subagent === null && !state.removed && state.openState === 'open',
  )
  if (!available || generation === undefined) {
    return undefined
  }
  return (
    <RootPill
      key={`${sessionId}:${String(generation)}`}
      bridge={bridge}
      translate={translate}
    />
  )
}

export { ParallelismPill }
