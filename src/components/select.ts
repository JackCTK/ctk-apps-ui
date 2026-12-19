import { LitElement, css, html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { Anchor, anchoredStyles } from '../anchor.js';
import { setPresence } from '../motion.js';
import { baseStyles } from '../shared-styles.js';
import { delegatingShadowRootOptions, hostLabelText, rerenderAfterUpdate } from '../form-control.js';

export interface CtkSelectOption {
  value: string;
  label: string;
  /** Any valid CSS `background` value — a color, `url(...)`, a gradient.
   * This is the whole point of this component over a native `<select>`,
   * which cannot render anything but text inside an `<option>`. */
  icon?: string;
}

/**
 * `<ctk-select>` — a custom listbox, not a native `<select>`, specifically
 * so every option can carry an icon or image swatch (set `icon` on each
 * option to any CSS `background` value). Same panel-ink border and
 * halftone shadow as everything else in the system.
 *
 * @fires ctk-change - detail: `{ value: string }`
 */
@customElement('ctk-select')
export class CtkSelect extends LitElement {
  static styles = css`
    ${baseStyles}
    ${anchoredStyles}
    :host {
      display: block;
      font-family: var(--ctk-font-body, 'Poppins', sans-serif);
    }
    .field {
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 0;
    }
    label {
      font-weight: 700;
      font-size: 0.76rem;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      color: var(--ctk-ink, #2b2740);
    }
    .hint {
      font-size: 0.74rem;
      color: var(--ctk-ink-soft, #5c5675);
    }
    .trigger {
      all: unset;
      box-sizing: border-box;
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
      cursor: pointer;
      font: inherit;
      font-size: 0.9rem;
      color: var(--ctk-ink, #2b2740);
      background: var(--ctk-bg-soft, #ffffff);
      border: 2.5px solid var(--ctk-panel-ink, #1a1725);
      border-radius: var(--ctk-radius-panel, 4px);
      padding: 10px 12px;
    }
    .trigger .arrow {
      width: 16px;
      height: 16px;
      margin-left: auto;
      flex: none;
      transition: transform 0.15s ease;
    }
    .trigger:focus-visible {
      outline: 3px solid var(--ctk-focus-ring, #5b3fe0);
      outline-offset: 2px;
    }
    .trigger:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .trigger[aria-expanded='true'] .arrow {
      transform: rotate(180deg);
    }
    .current {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
      flex: 1;
    }
    /* Long selected labels end in an ellipsis instead of growing the trigger. */
    .current > span:last-child {
      min-width: 0;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    .current.placeholder {
      color: var(--ctk-ink-soft, #5c5675);
      font-style: italic;
    }
    .opt-icon {
      width: 24px;
      height: 24px;
      border-radius: 5px;
      border: 2px solid var(--ctk-panel-ink, #1a1725);
      flex: none;
      background-size: cover;
      background-position: center;
    }
    [hidden] {
      display: none !important;
    }
    .listbox {
      list-style: none;
      margin: 0;
      padding: 6px;
      background: var(--ctk-bg-soft, #ffffff);
      border: 2.5px solid var(--ctk-panel-ink, #1a1725);
      border-radius: 4px;
      max-height: 280px;
      overflow-y: auto;
    }
    .option {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 10px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 0.88rem;
      color: var(--ctk-ink, #2b2740);
    }
    .option:focus-visible {
      outline: 2px solid var(--ctk-focus-ring, #5b3fe0);
      outline-offset: -2px;
    }
    .option:hover,
    .option:focus,
    .option.active {
      background: var(--ctk-accent-soft, #efe9ff);
    }
    .option[aria-selected='true'] {
      font-weight: 700;
    }
    .option[aria-selected='true']::after {
      content: '✓';
      margin-left: auto;
      padding-left: 8px;
      color: var(--ctk-accent-ink, #5b3fe0);
      font-weight: 700;
      flex: none;
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      margin: -1px;
      padding: 0;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
      border: 0;
    }
  `;

  @property() label = '';
  @property() hint = '';
  @property() value = '';
  @property() placeholder = 'Select an option';
  @property({ attribute: false }) options: CtkSelectOption[] = [];
  /** Field name submitted with the owning form. */
  @property() name = '';

  @property({ type: Boolean, reflect: true }) disabled = false;

  @state() private _open = false;
  @state() private _hostLabel = '';
  @state() private _formDisabled = false;
  /** Value at first render, restored on form reset when no `value` attribute was set. */
  #defaultValue: string | null = null;

  static formAssociated = true;
  static shadowRootOptions = delegatingShadowRootOptions;

  #internals = this.attachInternals();
  #anchor = new Anchor({ placement: 'bottom-start', gap: 10, matchWidth: true });

  connectedCallback() {
    super.connectedCallback();
    document.addEventListener('click', this.#onDocClick);
    queueMicrotask(() => this.#syncLabel());
  }

  #syncLabel() {
    this._hostLabel = hostLabelText(this, this.#internals);
  }

  firstUpdated() {
    this.#anchor.connect(
      this.renderRoot.querySelector<HTMLElement>('.trigger'),
      this.renderRoot.querySelector<HTMLElement>('.listbox'),
    );
  }

  disconnectedCallback() {
    document.removeEventListener('click', this.#onDocClick);
    this.#anchor.closed();
    super.disconnectedCallback();
  }

  render() {
    const selected = this.options.find((o) => o.value === this.value);
    return html`
      <div class="field">
        ${this.label
          ? html`<label id="lbl">${this.label}</label>`
          : this._hostLabel
            ? html`<span id="lbl" class="sr-only">${this._hostLabel}</span>`
            : null}
        <div class="cselect">
          <button
            type="button"
            class="trigger"
            aria-haspopup="listbox"
            aria-expanded=${this._open}
            aria-controls="listbox"
            aria-labelledby=${this.label || this._hostLabel ? 'lbl cur' : 'cur'}
            ?disabled=${this.disabled || this._formDisabled}
            @click=${this.#toggle}
            @keydown=${this.#onTriggerKeydown}
            @focus=${this.#syncLabel}
          >
            <span class="current ${selected ? '' : 'placeholder'}">
              ${selected?.icon ? html`<span class="opt-icon" style="background:${selected.icon}"></span>` : nothing}
              <span id="cur">${selected ? selected.label : this.placeholder}</span>
            </span>
            <svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="var(--ctk-panel-ink, #1a1725)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
          <ul
            id="listbox"
            class="listbox anchored scrolls match-width place-bottom-start"
            role="listbox"
            popover="manual"
            aria-labelledby=${this.label || this._hostLabel ? 'lbl' : nothing}
            hidden
          >
            ${this.options.map(
              (opt) => html`
                <li
                  class="option"
                  role="option"
                  tabindex="-1"
                  aria-selected=${opt.value === this.value}
                  @click=${(e: Event) => this.#choose(e, opt)}
                  @keydown=${(e: KeyboardEvent) => this.#onOptionKeydown(e, opt)}
                >
                  ${opt.icon ? html`<span class="opt-icon" style="background:${opt.icon}"></span>` : nothing}
                  <span>${opt.label}</span>
                </li>
              `,
            )}
          </ul>
        </div>
        ${this.hint ? html`<span class="hint">${this.hint}</span>` : null}
      </div>
    `;
  }

  updated(changed: Map<string, unknown>) {
    if (this.#defaultValue === null) this.#defaultValue = this.value;
    if (changed.has('value')) {
      this.#internals.setFormValue(this.value);
    }
    if ((changed.has('disabled') || changed.has('_formDisabled')) && (this.disabled || this._formDisabled)) {
      this._open = false;
    }
    if (changed.has('_open')) {
      setPresence(this.renderRoot.querySelector<HTMLElement>('.listbox'), this._open);
      if (this._open) this.#anchor.opened();
      else this.#anchor.closed();
    }
  }

  formResetCallback() {
    this.value = this.getAttribute('value') ?? this.#defaultValue ?? '';
  }

  formDisabledCallback(disabled: boolean) {
    this._formDisabled = disabled;
    rerenderAfterUpdate(this);
  }

  formStateRestoreCallback(state: string | File | FormData | null) {
    if (typeof state === 'string') this.value = state;
  }

  #toggle(e: Event) {
    e.stopPropagation();
    if (this.disabled || this._formDisabled) return;
    if (this._open) this.#close(false);
    else void this.#openAndFocus();
  }

  #choose(e: Event, opt: CtkSelectOption) {
    e.stopPropagation();
    this.value = opt.value;
    this.#close(true);
    this.dispatchEvent(new CustomEvent('ctk-change', { detail: { value: this.value }, bubbles: true, composed: true }));
  }

  #optionEls() {
    return Array.from(this.renderRoot.querySelectorAll<HTMLElement>('.option'));
  }

  /** Open the list and move focus to the selected option (or the first / last one). */
  async #openAndFocus(edge: 'first' | 'last' | 'selected' = 'selected') {
    this._open = true;
    await this.updateComplete;
    const els = this.#optionEls();
    if (!els.length) return;
    const sel = this.options.findIndex((o) => o.value === this.value);
    const idx = edge === 'last' ? els.length - 1 : edge === 'first' || sel < 0 ? 0 : sel;
    els[idx]?.focus();
  }

  #close(returnFocus: boolean) {
    this._open = false;
    if (returnFocus) this.renderRoot.querySelector<HTMLElement>('.trigger')?.focus();
  }

  /** Listbox pattern: arrows / Enter / Space open the list from the trigger. */
  #onTriggerKeydown(e: KeyboardEvent) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      void this.#openAndFocus(this._open ? (e.key === 'ArrowUp' ? 'last' : 'first') : 'selected');
    } else if (e.key === 'Escape' && this._open) {
      e.preventDefault();
      this.#close(true);
    }
  }

  #onOptionKeydown(e: KeyboardEvent, opt: CtkSelectOption) {
    const els = this.#optionEls();
    const idx = this.options.indexOf(opt);
    const focusAt = (i: number) => els[Math.max(0, Math.min(els.length - 1, i))]?.focus();
    switch (e.key) {
      case 'Enter':
      case ' ':
        e.preventDefault();
        this.#choose(e, opt);
        break;
      case 'Escape':
        e.preventDefault();
        e.stopPropagation(); // don't also close a surrounding dialog
        this.#close(true);
        break;
      case 'Tab':
        this.#close(false);
        break;
      case 'ArrowDown':
      case 'ArrowUp':
        e.preventDefault();
        focusAt(e.key === 'ArrowDown' ? idx + 1 : idx - 1);
        break;
      case 'Home':
      case 'End':
        e.preventDefault();
        focusAt(e.key === 'Home' ? 0 : els.length - 1);
        break;
      default:
        // Type-ahead: jump to the next option starting with the typed character.
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          const ch = e.key.toLocaleLowerCase();
          const order = [...this.options.slice(idx + 1), ...this.options.slice(0, idx + 1)];
          const hit = order.find((o) => o.label.toLocaleLowerCase().startsWith(ch));
          if (hit) focusAt(this.options.indexOf(hit));
        }
    }
  }

  #onDocClick = (e: Event) => {
    if (!e.composedPath().includes(this)) {
      this._open = false;
    }
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'ctk-select': CtkSelect;
  }
}
