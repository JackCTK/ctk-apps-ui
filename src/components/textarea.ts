import { LitElement, css, html, nothing, type PropertyValues } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import { fieldStyles } from './text-input.js';
import { delegatingShadowRootOptions, hostLabelText, syncValidity, rerenderAfterUpdate } from '../form-control.js';

/**
 * `<ctk-textarea>` — same panel styling as `<ctk-text-input>`, resizable
 * vertically.
 *
 * Form-associated like `<ctk-text-input>` (submits `value` under `name`,
 * joins validation, takes its name from a page `<label for>`). Enter inserts
 * a newline, as in a native textarea.
 *
 * @fires ctk-input - detail: `{ value: string }`
 * @fires ctk-change - detail: `{ value: string }`
 */
@customElement('ctk-textarea')
export class CtkTextarea extends LitElement {
  static styles = [
    fieldStyles,
    css`
      textarea {
        resize: vertical;
        min-height: 72px;
      }
    `,
  ];
  static formAssociated = true;
  static shadowRootOptions = delegatingShadowRootOptions;

  @property() label = '';
  @property() value = '';
  @property() placeholder = '';
  @property() hint = '';
  @property() error = '';
  @property({ type: Number }) rows = 3;
  @property({ type: Boolean, reflect: true }) disabled = false;
  /** Field name submitted with the owning form. */
  @property() name = '';
  @property() autocomplete = '';
  @property({ type: Boolean }) required = false;
  @property({ type: Number }) minlength?: number;
  @property({ type: Number }) maxlength?: number;

  @state() private _hostLabel = '';
  @state() private _formDisabled = false;

  @query('textarea') private _textarea!: HTMLTextAreaElement;

  #internals = this.attachInternals();

  connectedCallback() {
    super.connectedCallback();
    queueMicrotask(() => this.#syncLabel());
  }

  render() {
    const id = 'textarea';
    const describedBy = this.error.trim() ? 'error' : this.hint ? 'hint' : '';
    return html`
      <div class="field">
        ${this.label ? html`<label for=${id}>${this.label}</label>` : null}
        <div class="input-wrap">
          <textarea
            id=${id}
            class=${this.error ? 'has-error' : ''}
            .value=${this.value}
            placeholder=${this.placeholder}
            rows=${this.rows}
            autocomplete=${this.autocomplete || nothing}
            minlength=${this.minlength ?? nothing}
            maxlength=${this.maxlength ?? nothing}
            aria-label=${!this.label && this._hostLabel ? this._hostLabel : nothing}
            aria-invalid=${this.error ? 'true' : nothing}
            aria-describedby=${describedBy || nothing}
            ?required=${this.required}
            ?disabled=${this.disabled || this._formDisabled}
            @input=${this.#onInput}
            @change=${this.#onChange}
            @focus=${this.#syncLabel}
          ></textarea>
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
    syncValidity(this.#internals, this._textarea, this.disabled || this._formDisabled);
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

  #onInput() {
    this.value = this._textarea.value;
    this.dispatchEvent(new CustomEvent('ctk-input', { detail: { value: this.value }, bubbles: true, composed: true }));
  }

  #onChange() {
    this.dispatchEvent(new CustomEvent('ctk-change', { detail: { value: this.value }, bubbles: true, composed: true }));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ctk-textarea': CtkTextarea;
  }
}
