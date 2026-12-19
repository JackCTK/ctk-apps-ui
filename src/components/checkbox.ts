import { LitElement, css, html, nothing, type PropertyValues } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import { baseStyles } from '../shared-styles.js';
import { delegatingShadowRootOptions, hostLabelText, rerenderAfterUpdate } from '../form-control.js';

/**
 * `<ctk-checkbox>` — thick outline, fills with an accent color when
 * checked, a checkmark icon fades/scales in.
 *
 * Form-associated: inside a `<form>` it submits `value` under `name` when
 * checked and joins validation (`required`). With no `label` and no slotted
 * text, a page `<label>` (wrapping it or `for` its id) or the host's
 * `aria-label` names the inner checkbox, and clicking that label toggles it.
 *
 * @fires ctk-change - detail: `{ checked: boolean }`
 */
@customElement('ctk-checkbox')
export class CtkCheckbox extends LitElement {
  static styles = css`
    ${baseStyles}
    :host {
      display: inline-block;
      max-width: 100%;
      font-family: var(--ctk-font-body, 'Poppins', sans-serif);
    }
    label {
      display: flex;
      align-items: flex-start;
      max-width: 100%;
      gap: 10px;
      line-height: 1.4;
      font-size: 0.88rem;
      cursor: pointer;
      color: var(--ctk-ink, #2b2740);
    }
    label[aria-disabled='true'] {
      opacity: 0.5;
      cursor: not-allowed;
    }
    input {
      position: absolute;
      opacity: 0;
      width: 0;
      height: 0;
    }
    .box {
      width: 22px;
      height: 22px;
      border: 2.5px solid var(--ctk-panel-ink, #1a1725);
      border-radius: 5px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: none;
      background: var(--ctk-bg-soft, #ffffff);
      transition: background 0.15s ease;
    }
    input:checked + .box {
      background: var(--accent, var(--ctk-accent-strong, #6a47f0));
    }
    input:focus-visible + .box {
      outline: 3px solid var(--ctk-focus-ring, #5b3fe0);
      outline-offset: 2px;
    }
    svg {
      width: 14px;
      height: 14px;
      opacity: 0;
      transform: scale(0.5);
      transition: all 0.15s ease;
      stroke: #fff;
    }
    input:checked + .box svg {
      opacity: 1;
      transform: scale(1);
    }
  `;
  static formAssociated = true;
  static shadowRootOptions = delegatingShadowRootOptions;

  @property() label = '';
  @property({ type: Boolean, reflect: true }) checked = false;
  @property({ type: Boolean, reflect: true }) disabled = false;
  /** Field name submitted with the owning form. */
  @property() name = '';
  /** Submitted value when checked. */
  @property() value = 'on';
  @property({ type: Boolean }) required = false;

  @state() private _hostLabel = '';
  @state() private _formDisabled = false;
  @state() private _hasSlotText = false;

  @query('input') private _input!: HTMLInputElement;

  #internals = this.attachInternals();

  connectedCallback() {
    super.connectedCallback();
    this.#defaultChecked ??= this.hasAttribute('checked');
    this.addEventListener('click', this.#onHostClick);
    queueMicrotask(() => this.#syncLabel());
  }

  disconnectedCallback() {
    this.removeEventListener('click', this.#onHostClick);
    super.disconnectedCallback();
  }

  render() {
    const disabled = this.disabled || this._formDisabled;
    const useHostLabel = !this.label && !this._hasSlotText && this._hostLabel;
    return html`
      <label aria-disabled=${disabled}>
        <input
          type="checkbox"
          .checked=${this.checked}
          ?disabled=${disabled}
          ?required=${this.required}
          aria-label=${useHostLabel ? this._hostLabel : nothing}
          @change=${this.#onChange}
          @focus=${this.#syncLabel}
        />
        <span class="box">
          <svg viewBox="0 0 24 24" fill="none" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">
            <path d="M5 12l5 5 9-10" />
          </svg>
        </span>
        <slot @slotchange=${this.#onSlotChange}>${this.label}</slot>
      </label>
    `;
  }

  updated(changed: PropertyValues<this>) {
    super.updated(changed);
    this.#internals.setFormValue(this.checked ? this.value : null);
    const input = this._input;
    if (!input || this.disabled || this._formDisabled || input.validity.valid) this.#internals.setValidity({});
    else this.#internals.setValidity(input.validity, input.validationMessage, input);
  }

  /**
   * `checked` reflects to the attribute, so the attribute no longer holds the
   * markup default once the user toggles. Remember it on first connect.
   */
  #defaultChecked: boolean | null = null;

  formResetCallback() {
    this.checked = this.#defaultChecked ?? false;
  }

  formDisabledCallback(disabled: boolean) {
    this._formDisabled = disabled;
    rerenderAfterUpdate(this);
  }

  /**
   * A page `<label>` activates the host itself (the click's original target is
   * the host, not something inside the shadow root); forward it to the input.
   */
  #onHostClick = (e: MouseEvent) => {
    if (e.composedPath()[0] !== this || this.disabled || this._formDisabled) return;
    this._input?.click();
  };

  #onSlotChange(e: Event) {
    const slot = e.target as HTMLSlotElement;
    this._hasSlotText = slot
      .assignedNodes({ flatten: true })
      .some((n) => (n.textContent ?? '').trim().length > 0);
  }

  #syncLabel() {
    this._hostLabel = hostLabelText(this, this.#internals);
  }

  #onChange(e: Event) {
    this.checked = (e.target as HTMLInputElement).checked;
    this.dispatchEvent(
      new CustomEvent('ctk-change', { detail: { checked: this.checked }, bubbles: true, composed: true }),
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ctk-checkbox': CtkCheckbox;
  }
}
