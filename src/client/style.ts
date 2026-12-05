/** Rules scoped to the client-owned title action and anchored popover. */
export const style = `
.atp-anchor {
  display: inline-flex;
  min-width: 0;
  font-size: var(--dsh-content-font-size-secondary, 13px);
  line-height: calc(20px + var(--dsh-content-font-delta-secondary, 0px));
}
.atp-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  box-sizing: border-box;
  max-width: 100%;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-secondary, #d8dae0);
  font: inherit;
  font-variant-numeric: tabular-nums;
  line-height: inherit;
  white-space: nowrap;
  cursor: pointer;
}
.atp-pill:hover, .atp-anchor:has(.atp-dialog:popover-open) .atp-pill {
  color: var(--dsw-alias-label-primary, #f2f3f5);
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
.atp-title { margin: 0; color: var(--dsw-alias-label-primary, #f2f3f5); font-size: 15px; }
.atp-description { margin: 4px 0 12px; }
.atp-toggle { display: flex; align-items: center; gap: 8px; margin-bottom: 14px; cursor: pointer; }
.atp-toggle input { margin: 0; accent-color: var(--atp-accent); }
.atp-toggle:has(+ .atp-toggle), .atp-toggle:has(+ .atp-toggle-note) { margin-bottom: 6px; }
.atp-toggle-note { margin: 0 0 14px; color: var(--dsw-alias-label-tertiary, #b1b4bf); }
.atp-bounds, .atp-scale { display: flex; justify-content: space-between; }
.atp-slider { position: relative; height: 44px; direction: ltr; }
.atp-track {
  position: absolute;
  inset: 30px 8px auto;
  height: 4px;
  border-radius: 99px;
  background: var(--dsw-alias-separator-primary, #666a77);
}
.atp-selection { position: absolute; inset-block: 0; background: var(--atp-accent); }
/* A numeric pin points to the rail without covering either range thumb. */
.atp-now {
  position: absolute;
  bottom: calc(100% + 5px);
  transform: translateX(-50%);
  display: grid;
  place-items: center;
  min-width: 16px;
  height: 16px;
  box-sizing: border-box;
  padding-inline: 3px;
  border-radius: 99px;
  background: var(--dsw-alias-label-primary, #f2f3f5);
  color: var(--dsw-specific-menu, #25272c);
  font: 600 10px/1 sans-serif;
  font-variant-numeric: tabular-nums;
  pointer-events: none;
}
.atp-now::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  border: 4px solid transparent;
  border-top: 5px solid var(--dsw-alias-label-primary, #f2f3f5);
}
.atp-slider input {
  position: absolute;
  inset-inline: 0;
  top: 20px;
  appearance: none;
  width: 100%;
  height: 24px;
  margin: 0;
  background: transparent;
  pointer-events: none;
}
/* Overlapping bounds share one centered thumb with separately draggable halves. */
.atp-slider[data-equal='true'] input { --atp-thumb-height: 6px; }
.atp-slider[data-equal='true'] [data-thumb='lower'] { top: 17px; --atp-thumb-radius: 6px 6px 0 0; }
.atp-slider[data-equal='true'] [data-thumb='upper'] { top: 23px; --atp-thumb-radius: 0 0 6px 6px; }
.atp-slider input::-webkit-slider-thumb {
  appearance: none;
  width: 16px;
  height: var(--atp-thumb-height, 12px);
  border: 1px solid currentColor;
  border-radius: var(--atp-thumb-radius, 6px);
  background: var(--atp-accent);
  color: var(--dsw-alias-label-primary, #f2f3f5);
  pointer-events: auto;
  cursor: ew-resize;
}
.atp-slider input::-moz-range-thumb {
  box-sizing: border-box;
  width: 16px;
  height: var(--atp-thumb-height, 12px);
  border: 1px solid currentColor;
  border-radius: var(--atp-thumb-radius, 6px);
  background: var(--atp-accent);
  color: var(--dsw-alias-label-primary, #f2f3f5);
  pointer-events: auto;
  cursor: ew-resize;
}
.atp-slider input:focus-visible { z-index: 1; }
.atp-slider input:focus-visible::-webkit-slider-thumb { outline: 2px solid currentColor; outline-offset: 2px; }
.atp-slider input:focus-visible::-moz-range-thumb { outline: 2px solid currentColor; outline-offset: 2px; }
.atp-scale { margin-bottom: 12px; color: var(--dsw-alias-label-tertiary, #b1b4bf); }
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
