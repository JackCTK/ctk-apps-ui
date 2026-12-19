import { LitElement, css, html, nothing, type PropertyValues } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import { baseStyles } from '../shared-styles.js';
import { delegatingShadowRootOptions, hostLabelText, submitOnEnter, syncValidity, rerenderAfterUpdate } from '../form-control.js';

const fieldStyles = css`
  ${baseStyles}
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
  .error {
    font-size: 0.74rem;
    color: var(--ctk-danger, #ff5a7a);
    font-weight: 600;
  }
  .input-wrap {
    position: relative;
  }
  .input-wrap::before {
    content: '';
    position: absolute;
    inset: 0;
    transform: translate(4px, 4px);
    background-image: radial-gradient(var(--ctk-dot-color, rgba(26, 23, 37, 0.55)) 1.2px, transparent 1.4px);
    background-size: 5px 5px;
    border-radius: var(--ctk-radius-panel, 4px);
    transition: transform 0.15s ease;
  }
  .input-wrap:focus-within::before {
    transform: translate(6px, 6px);
  }
  input,
  textarea {
    position: relative;
    z-index: 1;
    width: 100%;
    box-sizing: border-box;
    font-family: inherit;
    font-size: 0.9rem;
    color: var(--ctk-ink, #2b2740);
    background: var(--ctk-bg-soft, #ffffff);
    border: 2.5px solid var(--ctk-panel-ink, #1a1725);
    border-radius: var(--ctk-radius-panel, 4px);
    padding: 10px 12px;
    outline: none;
    transition:
      transform 0.15s ease,
      border-width 0.1s ease;
  }
  input:focus,
  textarea:focus {
    transform: translate(-2px, -2px);
    border-width: 3px;
  }
  input::placeholder,
  textarea::placeholder {
    color: var(--ctk-ink-soft, #5c5675);
    font-style: italic;
    opacity: 1;
  }
  input:disabled,
  textarea:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  input.has-error,
  textarea.has-error {
    border-color: var(--ctk-danger, #ff5a7a);
  }
`;

/**
 * `<ctk-text-input>` — a text field styled as a small panel: `panel-ink`
 * border, halftone shadow, lift on focus instead of a glow ring.
 *
 * Form-associated: inside a `<form>` it submits `value` under `name`, joins
 * constraint validation (`required`, `minlength`, `pattern`, …), and Enter
 * submits the form. A page `<label for>` pointing at it names the inner input.
 *
 * @fires ctk-input - detail: `{ value: string }`, on every keystroke.
 * @fires ctk-change - detail: `{ value: string }`, on blur/commit.
 */
@customElement('ctk-text-input')
export class CtkTextInput extends LitElement {
  static styles = fieldStyles;
  static formAssociated = true;
  static shadowRootOptions = delegatingShadowRootOptions;

  @property() label = '';
  @property() value = '';
  @property() placeholder = '';
  @property() type: 'text' | 'email' | 'password' | 'number' | 'search' | 'tel' | 'url' = 'text';
  @property() hint = '';
  @property() error = '';
  @property({ type: Boolean, reflect: true }) disabled = false;
  /** Field name submitted with the owning form. */
  @property() name = '';
  /** Passed to the inner input, e.g. `username`, `current-password`, `email`. */
  @property() autocomplete = '';
  @property({ type: Boolean }) required = false;
  @property() inputmode = '';
  @property() enterkeyhint = '';
  @property({ type: Number }) minlength?: number;
  @property({ type: Number }) maxlength?: number;
  @property() pattern = '';

  @state() private _hostLabel = '';
  @state() private _formDisabled = false;

  @query('input') private _input!: HTMLInputElement;

  #internals = this.attachInternals();

  connectedCallback() {
    super.connectedCallback();
    queueMicrotask(() => this.#syncLabel());
  }

  render() {
    const id = 'input';
    const describedBy = this.error.trim() ? 'error' : this.hint ? 'hint' : '';
    return html`
      <div class="field">
        ${this.label ? html`<label for=${id}>${this.label}</label>` : null}
        <div class="input-wrap">
          <input
            id=${id}
            class=${this.error ? 'has-error' : ''}
            .value=${this.value}
            type=${this.type}
            placeholder=${this.placeholder}
            autocomplete=${this.autocomplete || nothing}
            inputmode=${this.inputmode || nothing}
            enterkeyhint=${this.enterkeyhint || nothing}
            minlength=${this.minlength ?? nothing}
            maxlength=${this.maxlength ?? nothing}
            pattern=${this.pattern || nothing}
            aria-label=${!this.label && this._hostLabel ? this._hostLabel : nothing}
            aria-invalid=${this.error ? 'true' : nothing}
            aria-describedby=${describedBy || nothing}
            ?required=${this.required}
            ?disabled=${this.disabled || this._formDisabled}
            @input=${this.#onInput}
            @change=${this.#onChange}
            @keydown=${this.#onKeydown}
            @focus=${this.#syncLabel}
          />
        </div>
        ${this.error.trim()
          ? html`<span class="error" id="error">${this.error}</span>`
          : this.hint
            ? html`<span class="hint" id="hint">${this.hint}</span>`
            : null}
      </div>
    `;
  }

  updated(changed: PropertyValues<this>) {
    super.updated(changed);
    this.#internals.setFormValue(this.value);
    syncValidity(this.#internals, this._input, this.disabled || this._formDisabled);
  }

  formResetCallback() {
    this.value = '';
  }

  formDisabledCallback(disabled: boolean) {
    this._formDisabled = disabled;
    rerenderAfterUpdate(this);
  }

  formStateRestoreCallback(state: string | File | FormData | null) {
    if (typeof state === 'string') this.value = state;
  }

  #syncLabel() {
    this._hostLabel = hostLabelText(this, this.#internals);
  }

  #onKeydown(e: KeyboardEvent) {
    submitOnEnter(e, this.#internals);
  }

  #onInput() {
    this.value = this._input.value;
    this.dispatchEvent(new CustomEvent('ctk-input', { detail: { value: this.value }, bubbles: true, composed: true }));
  }

  #onChange() {
    this.dispatchEvent(new CustomEvent('ctk-change', { detail: { value: this.value }, bubbles: true, composed: true }));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ctk-text-input': CtkTextInput;
  }
}

export { fieldStyles };
