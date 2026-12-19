import { LitElement, css, html, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { playEnter, playExit, supportsPopover } from '../motion.js';
import { baseStyles } from '../shared-styles.js';

export type CtkToastVariant = 'info' | 'success' | 'warning' | 'danger';

/**
 * `<ctk-toast>` — a single notification bubble. Usually created through
 * `showToast()` rather than placed in markup, which stacks toasts in a
 * fixed corner of the page and removes them when they dismiss.
 *
 * @slot - Message content (plain text is fine).
 * @fires ctk-dismiss - Fired once the toast is removed, no payload.
 */
@customElement('ctk-toast')
export class CtkToast extends LitElement {
  static styles = css`
    ${baseStyles}
    :host {
      display: block;
      max-width: 100%;
      pointer-events: auto;
      font-family: var(--ctk-font-body, 'Poppins', sans-serif);
    }
    .toast {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      min-width: min(240px, calc(100vw - 32px));
      max-width: min(360px, calc(100vw - 32px));
      padding: 12px 14px;
      border: 2.5px solid var(--ctk-panel-ink, #1a1725);
      border-radius: var(--ctk-radius-card, 6px);
      background: var(--ctk-bg-soft, #ffffff);
      color: var(--ctk-ink, #2b2740);
      box-shadow: 4px 4px 0 var(--ctk-panel-ink, #1a1725);
      font-size: 0.88rem;
      line-height: 1.4;
    }
    .dot {
      width: 12px;
      height: 12px;
      margin-top: 4px;
      flex: none;
      border: 2px solid var(--ctk-panel-ink, #1a1725);
      border-radius: 50%;
      background: var(--ctk-accent, #7c5cff);
    }
    :host([variant='success']) .dot { background: #3ecf8e; }
    :host([variant='warning']) .dot { background: #ffc233; }
    :host([variant='danger']) .dot { background: var(--ctk-danger, #ff5a7a); }
    .message {
      flex: 1;
      min-width: 0;
    }
    .close {
      all: unset;
      cursor: pointer;
      font-weight: 700;
      padding: 0 2px;
      color: var(--ctk-ink-soft, #5c5675);
    }
    .close:focus-visible {
      outline: 2px solid var(--ctk-accent, #7c5cff);
      outline-offset: 2px;
    }
  `;

  @property({ reflect: true }) variant: CtkToastVariant = 'info';
  /** Milliseconds before auto-dismiss. `0` keeps it until closed by hand. */
  @property({ type: Number }) duration = 4000;
  /**
   * Give the toast its own `status` / `alert` role. `showToast()` turns this
   * off and announces through a page-level live region instead, because a
   * live region inserted together with its text is often not read out.
   */
  @property({ type: Boolean, attribute: false }) announce = true;

  #timer?: number;
  #dismissing = false;

  connectedCallback() {
    super.connectedCallback();
    if (this.duration > 0 && !this.#dismissing) {
      this.#timer = window.setTimeout(() => this.dismiss(), this.duration);
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    window.clearTimeout(this.#timer);
  }

  firstUpdated() {
    // The toast is appended to a region outside any Lit template, so the
    // `animate` directive cannot drive its removal. Play the same keyframes
    // directly and remove the node once the exit finishes.
    playEnter(this);
  }

  render() {
    return html`
      <div class="toast" role=${this.announce ? (this.variant === 'danger' ? 'alert' : 'status') : nothing}>
        <span class="dot"></span>
        <span class="message"><slot></slot></span>
        <button class="close" type="button" aria-label="Dismiss" @click=${this.dismiss}>×</button>
      </div>
    `;
  }

  /** Move focus to this toast's dismiss button. */
  focusClose() {
    this.renderRoot.querySelector<HTMLElement>('.close')?.focus();
  }

  dismiss = () => {
    if (this.#dismissing) return;
    this.#dismissing = true;
    window.clearTimeout(this.#timer);
    // If focus is in this toast, hand it to a neighbouring toast so keyboard
    // users stay in the stack instead of falling back to <body>.
    const hadFocus = this.matches(':focus-within');
    const next = (this.nextElementSibling ?? this.previousElementSibling) as CtkToast | null;
    playExit(this).then(() => {
      if (hadFocus && next instanceof CtkToast) next.focusClose();
      this.remove();
      this.dispatchEvent(new CustomEvent('ctk-dismiss', { bubbles: true, composed: true }));
    });
  };
}

/**
 * Show a toast in the top-right corner. Returns the element so callers can
 * dismiss it early with `toast.dismiss()`.
 */
export function showToast(
  message: string,
  options: { variant?: CtkToastVariant; duration?: number } = {},
): CtkToast {
  const region = toastRegion();
  const toast = document.createElement('ctk-toast') as CtkToast;
  toast.variant = options.variant ?? 'info';
  toast.announce = false;
  announce(message, toast.variant === 'danger' ? 'assertive' : 'polite');
  if (options.duration !== undefined) toast.duration = options.duration;
  toast.textContent = message;
  region.appendChild(toast);
  raise(region);
  return toast;
}

/**
 * The page-level stack every `showToast()` adds to. It is a named region so
 * screen-reader users can find past toasts, and a manual popover so it sits in
 * the top layer, above an open `<ctk-modal>` instead of behind its backdrop.
 */
function toastRegion(): HTMLElement {
  let region = document.querySelector<HTMLElement>('.ctk-toast-region');
  if (region) return region;
  region = document.createElement('div');
  region.className = 'ctk-toast-region';
  region.setAttribute('role', 'region');
  region.setAttribute('aria-label', 'Notifications');
  if (supportsPopover()) region.setAttribute('popover', 'manual');
  Object.assign(region.style, {
    position: 'fixed',
    inset: '16px 16px auto 16px',
    margin: '0',
    padding: '0',
    border: '0',
    background: 'transparent',
    overflow: 'visible',
    width: 'auto',
    height: 'auto',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    pointerEvents: 'none',
    gap: '10px',
    zIndex: '1000',
  });
  document.body.appendChild(region);
  return region;
}

/**
 * Put the region on top of the top layer. A modal opened after the first
 * toast would otherwise cover it, so re-show it each time a toast is added.
 */
function raise(region: HTMLElement) {
  if (!region.hasAttribute('popover')) return;
  try {
    if (region.matches(':popover-open')) region.hidePopover();
    region.showPopover();
  } catch {
    /* not connected or not a popover: stays a fixed element with z-index */
  }
}

const liveRegions: Partial<Record<'polite' | 'assertive', HTMLElement>> = {};

function liveRegion(politeness: 'polite' | 'assertive'): HTMLElement {
  let el = liveRegions[politeness];
  if (el?.isConnected) return el;
  el = document.createElement('div');
  el.className = `ctk-live-region ctk-live-region--${politeness}`;
  el.setAttribute('role', politeness === 'assertive' ? 'alert' : 'status');
  el.setAttribute('aria-live', politeness);
  el.setAttribute('aria-atomic', 'true');
  Object.assign(el.style, {
    position: 'absolute',
    width: '1px',
    height: '1px',
    margin: '-1px',
    padding: '0',
    overflow: 'hidden',
    clipPath: 'inset(50%)',
    whiteSpace: 'nowrap',
    border: '0',
  });
  document.body.appendChild(el);
  liveRegions[politeness] = el;
  return el;
}

/**
 * Read `message` out to screen readers with `document.ariaNotify()` where the
 * browser has it, else through a page-level live region that stays in the DOM. The text is set a moment after the region exists and is
 * cleared first, so repeating the same message is announced again.
 */
export function announce(message: string, politeness: 'polite' | 'assertive' = 'polite') {
  const doc = document as Document & {
    ariaNotify?: (message: string, options?: { priority?: 'normal' | 'high' }) => void;
  };
  if (typeof doc.ariaNotify === 'function') {
    doc.ariaNotify(message, { priority: politeness === 'assertive' ? 'high' : 'normal' });
    return;
  }
  const el = liveRegion(politeness);
  el.textContent = '';
  window.setTimeout(() => {
    el.textContent = message;
  }, 100);
}

declare global {
  interface HTMLElementTagNameMap {
    'ctk-toast': CtkToast;
  }
}
