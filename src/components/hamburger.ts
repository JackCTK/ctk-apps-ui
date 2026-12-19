import { LitElement, css, html } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { setPresence } from '../motion.js';
import { baseStyles } from '../shared-styles.js';

/**
 * `<ctk-hamburger>` — a menu button that opens a left drawer. Put any
 * content in the default slot; links inside the drawer close it when
 * clicked.
 *
 * The drawer is a modal `<dialog>`: the page behind it is inert, focus
 * stays inside, and Escape, the back gesture or a backdrop click close it.
 * Focus returns to the menu button on close.
 *
 * @slot - Drawer content (links, buttons, anything).
 * @fires ctk-toggle - detail: `{ open: boolean }`, whenever `open` changes after the first render.
 */
@customElement('ctk-hamburger')
export class CtkHamburger extends LitElement {
  static styles = css`
    ${baseStyles}
    :host {
      display: inline-block;
      max-width: 100%;
      font-family: var(--ctk-font-body, 'Poppins', sans-serif);
      color: var(--ctk-ink, #2b2740);
    }
    [hidden] {
      display: none !important;
    }
    .burger {
      all: unset;
      box-sizing: border-box;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      cursor: pointer;
      background: var(--ctk-bg-soft, #ffffff);
      border: 2.5px solid var(--ctk-panel-ink, #1a1725);
      border-radius: var(--ctk-radius-card, 6px);
      box-shadow: 3px 3px 0 var(--ctk-panel-ink, #1a1725);
    }
    .burger:focus-visible {
      outline: 2px solid var(--ctk-accent, #7c5cff);
      outline-offset: 2px;
    }
    .icon {
      display: flex;
      flex-direction: column;
      gap: 4px;
      width: 18px;
    }
    .icon span {
      display: block;
      height: 2.5px;
      background: var(--ctk-panel-ink, #1a1725);
      border-radius: 2px;
      transition: transform var(--ctk-motion-enter, 200ms) ease-out, opacity var(--ctk-motion-enter, 200ms) ease-out;
    }
    .burger[aria-expanded='true'] .icon span:nth-child(1) {
      transform: translateY(6.5px) rotate(45deg);
    }
    .burger[aria-expanded='true'] .icon span:nth-child(2) {
      opacity: 0;
    }
    .burger[aria-expanded='true'] .icon span:nth-child(3) {
      transform: translateY(-6.5px) rotate(-45deg);
    }
    @media (prefers-reduced-motion: reduce) {
      .icon span {
        transition: none;
      }
    }
    .drawer {
      /* Undo the UA modal-dialog box (centered, padded) for a left drawer. */
      position: fixed;
      inset: 0 auto 0 0;
      margin: 0;
      padding: 0;
      width: 280px;
      max-width: 85vw;
      height: 100dvh;
      max-height: none;
      overflow-y: auto;
      /* Scroll gestures in the drawer and over the backdrop stay off the page. */
      overscroll-behavior: contain;
      border: 0;
      border-right: 3px solid var(--ctk-panel-ink, #1a1725);
      background: var(--ctk-bg-soft, #ffffff);
      color: var(--ctk-ink, #2b2740);
      box-shadow: 6px 0 0 var(--ctk-panel-ink, #1a1725);
      font-family: var(--ctk-font-body, 'Poppins', sans-serif);
    }
    .drawer::backdrop {
      background: rgba(26, 23, 37, 0.55);
      overflow: hidden;
      overscroll-behavior: contain;
    }
    /* Fills the dialog, so a click that lands on the <dialog> itself is a
       click on the backdrop. */
    .inner {
      box-sizing: border-box;
      min-height: 100%;
      padding: 20px 16px;
    }
  `;

  /** Whether the drawer is open. Reflected to the attribute. */
  @property({ type: Boolean, reflect: true }) open = false;
  /** Accessible name for the button and the drawer. */
  @property() label = 'Menu';

  updated(changed: Map<string, unknown>) {
    if (changed.has('open')) {
      setPresence(this.renderRoot.querySelector<HTMLElement>('.drawer'), this.open, 'slide-left');
      // The first update has no previous value, so skip it.
      if (changed.get('open') !== undefined) {
        this.dispatchEvent(
          new CustomEvent('ctk-toggle', { detail: { open: this.open }, bubbles: true, composed: true }),
        );
      }
    }
  }

  render() {
    return html`
      <button
        class="burger"
        type="button"
        aria-label=${this.label}
        aria-expanded=${this.open ? 'true' : 'false'}
        aria-controls="drawer"
        @click=${() => (this.open = !this.open)}
      >
        <span class="icon" aria-hidden="true"><span></span><span></span><span></span></span>
      </button>
      <dialog
        id="drawer"
        class="drawer"
        aria-label=${this.label}
        @click=${this.#onDrawerClick}
        @cancel=${this.#onCancel}
        @close=${this.#onNativeClose}
      >
        <div class="inner"><slot></slot></div>
      </dialog>
    `;
  }

  #onDrawerClick(e: Event) {
    const target = e.target as Element | null;
    // A click on the <dialog> itself (not .inner) is on the backdrop.
    if (target === e.currentTarget) {
      this.open = false;
      return;
    }
    // Clicking a link inside the drawer navigates, so close it first.
    if (target?.closest?.('a[href]')) this.open = false;
  }

  #onCancel(e: Event) {
    // Escape / back gesture: let `open = false` play the exit, then close.
    e.preventDefault();
    this.open = false;
  }

  #onNativeClose() {
    if (this.open) this.open = false;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ctk-hamburger': CtkHamburger;
  }
}
