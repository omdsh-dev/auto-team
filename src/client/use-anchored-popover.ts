import type { RefObject } from 'react'
import { useEffect, useRef, useState } from 'react'

/** Keep a native top-layer popover next to its title-row trigger. */
export function useAnchoredPopover(): {
  open: boolean
  panel: RefObject<HTMLDivElement | null>
  trigger: RefObject<HTMLButtonElement | null>
} {
  const [open, setOpen] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const element = panel.current
    const button = trigger.current
    if (element !== null && button !== null) {
      const edge = 8
      const gap = 6
      const place = (): void => {
        if (!element.matches(':popover-open')) {
          return
        }
        const anchor = button.getBoundingClientRect()
        const viewport = document.documentElement
        const below = viewport.clientHeight - anchor.bottom - gap - edge
        const above = anchor.top - gap - edge
        const flip = element.scrollHeight > below && above > below
        let space = below
        if (flip) {
          space = above
        }
        const maxHeight = Math.max(0, space)
        element.style.maxHeight = `${String(maxHeight)}px`
        const left = Math.max(
          edge,
          Math.min(
            anchor.left,
            viewport.clientWidth - element.offsetWidth - edge,
          ),
        )
        let top = anchor.bottom + gap
        if (flip) {
          top = anchor.top - gap - element.offsetHeight
        }
        element.style.left = `${String(left)}px`
        element.style.top = `${String(top)}px`
      }
      const resize = new ResizeObserver(place)
      const syncOpen = (): void => {
        const visible = element.matches(':popover-open')
        if (visible) {
          place()
          resize.observe(button)
          resize.observe(element)
        } else {
          resize.disconnect()
        }
        setOpen(visible)
      }
      element.addEventListener('toggle', syncOpen)
      globalThis.addEventListener('resize', place)
      globalThis.addEventListener('scroll', place, true)
      return (): void => {
        resize.disconnect()
        element.removeEventListener('toggle', syncOpen)
        globalThis.removeEventListener('resize', place)
        globalThis.removeEventListener('scroll', place, true)
      }
    }
    return (): void => {
      // No mounted elements to clean up.
    }
  }, [])
  return { open, panel, trigger }
}
