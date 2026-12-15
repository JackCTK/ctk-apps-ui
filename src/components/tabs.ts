import { LitElement, css, html, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { baseStyles } from '../shared-styles.js';

export interface CtkTabItem {
  value: string;
  label: string;
  disabled?: boolean;
}

/**
 * `<ctk-tabs>` — a pill-shaped segmented control (not full tab panels).
 * It only tracks and announces which tab is selected; render your own
 * panel content based on `value` / the `ctk-change` event, the same way
 * you would drive panels off any other piece of selection state.
 *
 * `mode="tabs"` (default) exposes a tablist; set `panel` to the id of the
 * panel it controls when there is one. `mode="segmented"` exposes a radio
 * group instead — use it for filters and view switches that have no panel.
 * Either way only the selected item is in the Tab order and the arrow keys,
 * Home and End move the selection. `label` names the group.
 *
 * @fires ctk-change - detail: `{ value: string }`
 */
@customElement('ctk-tabs')
export class CtkTabs extends LitElement {
  static styles = css`
    ${baseStyles}
    :host {
      display: inline-block;
      max-width: 100%;
      font-family: var(--ctk-font-body, 'Poppins', sans-serif);
    }
    .segtabs {
      display: inline-flex;
      max-width: 100%;
      overflow-x: auto;
      scrollbar-width: none;
      gap: 2px;
      background: var(--ctk-bg-soft, #ffffff);
      border: 2.5px solid var(--ctk-panel-ink, #1a1725);
      border-radius: var(--ctk-radius-pill, 999px);
      padding: 3px;
    }
    button {
      all: unset;
      box-sizing: border-box;
      cursor: pointer;
      padding: 7px 16px;
      flex: none;
      white-space: nowrap;
      border-radius: var(--ctk-radius-pill, 999px);
      font-weight: 700;
      font-size: 0.82rem;
      color: var(--ctk-ink-soft, #5c5675);
    }
    button:hover:not(:disabled):not([aria-selected='true']):not([aria-checked='true']) {
      color: var(--ctk-ink, #2b2740);
    }
    button:focus-visible {
      outline: 3px solid var(--ctk-focus-ring, #5b3fe0);
      outline-offset: 1px;
    }
    button:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
    button[aria-selected='true'],
    button[aria-checked='true'] {
      background: var(--ctk-panel-ink, #1a1725);
      color: var(--ctk-bg-soft, #ffffff);
    }
  `;

  @property({ attribute: false }) tabs: CtkTabItem[] = [];
  @property() value = '';
  @property() mode: 'tabs' | 'segmented' = 'tabs';
  /** Accessible name of the group (`aria-label`). */
  @property() label = '';
  /** Id of the controlled panel (tabs mode), in the same tree as this element. */
  @property() panel = '';

  render() {
    const segmented = this.mode === 'segmented';
    const sel = this.tabs.findIndex((t) => t.value === this.value && !t.disabled);
    const focusIdx = sel >= 0 ? sel : this.tabs.findIndex((t) => !t.disabled);
    return html`
      <div
        class="segtabs"
        role=${segmented ? 'radiogroup' : 'tablist'}
        aria-label=${this.label || this.getAttribute('aria-label') || nothing}
        @keydown=${this.#onKeydown}
      >
        ${this.tabs.map(
          (tab, i) => html`
            <button
              type="button"
              role=${segmented ? 'radio' : 'tab'}
              aria-selected=${segmented ? nothing : String(tab.value === this.value)}
              aria-checked=${segmented ? String(tab.value === this.value) : nothing}
              aria-controls=${!segmented && this.panel ? this.panel : nothing}
              tabindex=${i === focusIdx ? 0 : -1}
              ?disabled=${tab.disabled}
              @click=${() => this.#select(tab)}
            >
              ${tab.label}
            </button>
          `,
        )}
      </div>
    `;
  }

  #onKeydown(e: KeyboardEvent) {
    const keys = ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End'];
    if (!keys.includes(e.key)) return;
    const enabled = this.tabs.map((t, i) => (t.disabled ? -1 : i)).filter((i) => i >= 0);
    if (!enabled.length) return;
    e.preventDefault();
    const cur = Math.max(0, enabled.indexOf(this.tabs.findIndex((t) => t.value === this.value)));
    const back = e.key === 'ArrowLeft' || e.key === 'ArrowUp';
    const nextPos =
      e.key === 'Home' ? 0 : e.key === 'End' ? enabled.length - 1 : (cur + (back ? -1 : 1) + enabled.length) % enabled.length;
    const idx = enabled[nextPos];
    this.#select(this.tabs[idx]);
    void this.updateComplete.then(() => this.renderRoot.querySelectorAll<HTMLElement>('button')[idx]?.focus());
  }

  #select(tab: CtkTabItem) {
    if (tab.disabled || tab.value === this.value) return;
    this.value = tab.value;
    this.dispatchEvent(new CustomEvent('ctk-change', { detail: { value: this.value }, bubbles: true, composed: true }));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ctk-tabs': CtkTabs;
  }
}
