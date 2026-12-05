/** Rules scoped to the client-owned title action and anchored popover. */
export const style = `
.atp-anchor {
  display: inline-flex;
  min-width: 0;
  font-size: calc(var(--dsh-content-font-size-secondary, 13px) - 1px);
  line-height: calc(20px + var(--dsh-content-font-delta-secondary, 0px));
}
.atp-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  box-sizing: border-box;
  max-width: 100%;
  padding: 1px 8px;
  border: 0;
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-tertiary, #b1b4bf);
  font: inherit;
  font-variant-numeric: tabular-nums;
  line-height: inherit;
  white-space: nowrap;
  cursor: pointer;
}
.atp-pill:hover, .atp-anchor:has(.atp-dialog:popover-open) .atp-pill {
  background: var(--dsw-alias-interactive-bg-hover, #363943);
  color: var(--dsw-alias-label-secondary, #d8dae0);
}
.atp-pill svg { flex: none; }
.atp-pill-label { overflow: hidden; text-overflow: ellipsis; }
.atp-dialog {
  position: fixed;
  inset: auto;
  margin: 0;
  box-sizing: border-box;
  width: min(360px, calc(100vw - 24px));
  max-height: calc(100dvh - 24px);
  overflow: auto;
  backdrop-filter: var(--dsw-menu-backdrop-filter);
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-lg, 12px);
  background: var(--dsw-specific-menu, #25272c);
  color: var(--dsw-alias-label-secondary, #d8dae0);
  box-shadow: var(--dsw-elevation-prominent, 0 12px 40px #0007);
  --dsw-elevation-stroke-color: var(--dsw-alias-border-l1);
  --atp-accent: var(--dsw-alias-brand-primary-new-colorprimary-new-color, #7b9af7);
  font: inherit;
  font-size: 13px;
  line-height: 1.5;
}
.atp-body { padding: 16px; }
.atp-heading { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.atp-close { border: 0; border-radius: var(--dsw-radius-sm, 6px); background: transparent; color: inherit; font: inherit; cursor: pointer; }
.atp-close:hover { background: var(--dsw-alias-interactive-bg-hover, #363943); }
.atp-title { margin: 0; color: var(--dsw-alias-label-primary, #f2f3f5); font-size: 15px; }
.atp-description { margin: 4px 0 12px; }
.atp-toggle { display: flex; align-items: center; gap: 8px; margin-bottom: 14px; cursor: pointer; }
.atp-toggle input { margin: 0; accent-color: var(--atp-accent); }
.atp-toggle:has(+ .atp-toggle), .atp-toggle:has(+ .atp-toggle-note) { margin-bottom: 6px; }
.atp-toggle-note { margin: 0 0 14px; color: var(--dsw-alias-label-tertiary, #b1b4bf); }
.atp-bounds, .atp-scale { display: flex; justify-content: space-between; }
.atp-slider { position: relative; height: 52px; direction: ltr; }
.atp-track {
  position: absolute;
  inset: 18px 8px auto;
  height: 4px;
  border-radius: 99px;
  background: var(--dsw-alias-separator-primary, #666a77);
}
.atp-selection { position: absolute; inset-block: 0; background: var(--atp-accent); }
.atp-now {
  position: absolute;
  top: 22px;
  transform: translateX(-50%);
  color: var(--dsw-alias-label-primary, #f2f3f5);
  font: 600 10px/1 sans-serif;
  pointer-events: none;
}
.atp-slider input {
  position: absolute;
  inset-inline: 0;
  top: 6px;
  appearance: none;
  width: 100%;
  height: 24px;
  margin: 0;
  background: transparent;
  pointer-events: none;
}
/* Separate thumb hit targets vertically, so both can be dragged even at an equal bound. */
.atp-slider [data-thumb='upper'] { top: 18px; }
.atp-slider input::-webkit-slider-thumb {
  appearance: none;
  width: 16px;
  height: 12px;
  border: 1px solid currentColor;
  border-radius: 6px;
  background: var(--atp-accent);
  color: var(--dsw-alias-label-primary, #f2f3f5);
  pointer-events: auto;
  cursor: ew-resize;
}
.atp-slider input::-moz-range-thumb {
  box-sizing: border-box;
  width: 16px;
  height: 12px;
  border: 1px solid currentColor;
  border-radius: 6px;
  background: var(--atp-accent);
  color: var(--dsw-alias-label-primary, #f2f3f5);
  pointer-events: auto;
  cursor: ew-resize;
}
.atp-slider input:focus-visible { z-index: 1; }
.atp-slider input:focus-visible::-webkit-slider-thumb { outline: 2px solid currentColor; outline-offset: 2px; }
.atp-slider input:focus-visible::-moz-range-thumb { outline: 2px solid currentColor; outline-offset: 2px; }
.atp-scale { color: var(--dsw-alias-label-tertiary, #b1b4bf); }
.atp-running { margin: 8px 0 12px; font-variant-numeric: tabular-nums; }
.atp-actions { display: flex; justify-content: flex-end; gap: 8px; }
.atp-actions button {
  padding: 4px 10px;
  border: 1px solid var(--dsw-alias-border-l1, #666a77);
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.atp-actions .atp-apply:not(:disabled) { border-color: var(--atp-accent); }
.atp-actions button:disabled { opacity: .55; cursor: default; }
`
