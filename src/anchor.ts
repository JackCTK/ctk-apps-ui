import { css } from 'lit';
import { supportsPopover } from './motion.js';

/**
 * Places a floating panel (menu, listbox, calendar, tooltip) next to the
 * control that opened it.
 *
 * The panel carries `popover="manual"`, so it opens in the top layer: no
 * ancestor `overflow` clips it and it shows above modals. Placement uses CSS
 * anchor positioning (`position-area` + `position-try-fallbacks`), which flips
 * the panel to the other side at a viewport edge. Where the browser lacks
 * anchor positioning or popover, a small script places the panel with
 * `position: fixed` instead, and follows scroll and resize while it is open.
 *
 * Both elements must live in the same shadow root.
 */

export type AnchorPlacement = 'bottom-start' | 'top' | 'bottom';

export interface AnchorOptions {
  placement: AnchorPlacement;
  /** Gap between the control and the panel, in px. */
  gap: number;
  /** Make the panel exactly as wide as the control. */
  matchWidth?: boolean;
}

export const supportsAnchor = (): boolean =>
  typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('anchor-name: --a');

/** True when the native CSS path can be used; false means the script places the panel. */
const nativePath = (): boolean => supportsAnchor() && supportsPopover();

/** Margin from the viewport edge used by the script fallback. */
const EDGE = 8;

let counter = 0;

/**
 * Shared CSS for an anchored panel. Add the `anchored` class and one of
 * `place-bottom-start`, `place-top`, `place-bottom` to the panel.
 */
export const anchoredStyles = css`
  /* Undo the UA popover box (centered in the viewport, Canvas colors). */
  .anchored[popover] {
    position: fixed;
    inset: auto;
    margin: 0;
    overflow: visible;
    color: inherit;
  }
  .anchored.scrolls[popover] {
    overflow-y: auto;
  }
  @supports (anchor-name: --a) {
    .anchored[popover] {
      position-try-fallbacks: flip-block;
    }
    .anchored.place-bottom-start[popover] {
      position-area: bottom span-right;
      margin-top: var(--ctk-anchor-gap, 8px);
      position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;
    }
    .anchored.place-bottom[popover] {
      position-area: bottom;
      margin-top: var(--ctk-anchor-gap, 8px);
    }
    .anchored.place-top[popover] {
      position-area: top;
      margin-bottom: var(--ctk-anchor-gap, 8px);
    }
    .anchored.match-width[popover] {
      width: anchor-size(width);
    }
  }
`;

/**
 * Links a control and its panel. Call `connect()` once both are rendered,
 * `opened()` after the panel is shown, and `closed()` when it hides.
 */
export class Anchor {
  #name = `--ctk-anchor-${++counter}`;
  #anchor: HTMLElement | null = null;
  #panel: HTMLElement | null = null;
  #frame = 0;

  constructor(private options: AnchorOptions) {}

  connect(anchor: HTMLElement | null, panel: HTMLElement | null) {
    this.#anchor = anchor;
    this.#panel = panel;
    if (!anchor || !panel) return;
    panel.style.setProperty('--ctk-anchor-gap', `${this.options.gap}px`);
    if (nativePath()) {
      anchor.style.setProperty('anchor-name', this.#name);
      panel.style.setProperty('position-anchor', this.#name);
    }
  }

  opened() {
    if (nativePath()) return;
    this.#place();
    window.addEventListener('scroll', this.#onMove, { capture: true, passive: true });
    window.addEventListener('resize', this.#onMove, { passive: true });
  }

  closed() {
    window.removeEventListener('scroll', this.#onMove, { capture: true });
    window.removeEventListener('resize', this.#onMove);
    cancelAnimationFrame(this.#frame);
  }

  #onMove = () => {
    cancelAnimationFrame(this.#frame);
    this.#frame = requestAnimationFrame(() => this.#place());
  };

  /** Script fallback: fixed coordinates from the control's box, flipped to stay on screen. */
  #place() {
    const anchor = this.#anchor;
    const panel = this.#panel;
    if (!anchor || !panel) return;
    const { placement, gap, matchWidth } = this.options;
    const a = anchor.getBoundingClientRect();
    Object.assign(panel.style, { position: 'fixed', margin: '0', inset: 'auto', zIndex: '1000' });
    if (matchWidth) panel.style.width = `${a.width}px`;
    // offsetWidth/Height ignore the enter animation's scale transform.
    const p = { width: panel.offsetWidth, height: panel.offsetHeight };
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;

    const below = a.bottom + gap;
    const above = a.top - gap - p.height;
    let top: number;
    if (placement === 'top') top = above >= EDGE || below + p.height > vh - EDGE ? above : below;
    else top = below + p.height <= vh - EDGE || above < EDGE ? below : above;

    let left = placement === 'bottom-start' ? a.left : a.left + a.width / 2 - p.width / 2;
    if (placement === 'bottom-start' && left + p.width > vw - EDGE) left = a.right - p.width;
    left = Math.max(EDGE, Math.min(left, vw - EDGE - p.width));

    panel.style.top = `${Math.round(top)}px`;
    panel.style.left = `${Math.round(left)}px`;
  }
}
