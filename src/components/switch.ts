import { LitElement, css, html } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { delegatingShadowRootOptions, rerenderAfterUpdate } from '../form-control.js';
import { baseStyles } from '../shared-styles.js';

/**
 * `<ctk-switch>` — an on/off toggle for settings that take effect
 * immediately. Use `<ctk-checkbox>` for form values submitted later.
 *
 * @slot - Label text, shown beside the track.
 * @fires ctk-change - detail: `{ checked: boolean }`
 */
@customElement('ctk-switch')
export class CtkSwitch extends LitElement {
  static styles = css`
    ${baseStyles}
    :host {
      display: inline-block;
      max-width: 100%;
      font-family: var(--ctk-font-body, 'Poppins', sans-serif);
    }
    button {
      all: unset;
      box-sizing: border-box;
      display: inline-flex;
      max-width: 100%;
      align-items: center;
      gap: 10px;
      line-height: 1.3;
      font-size: 0.88rem;
      color: var(--ctk-ink, #2b2740);
      cursor: pointer;
    }
    button:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    button:focus-visible .track {
      outline: 2px solid var(--ctk-accent, #7c5cff);
      outline-offset: 2px;
    }
    .track {
      /* The thumb offsets below are measured inside the border. */
      box-sizing: content-box;
      position: relative;
      width: 48px;
      height: 24px;
      flex: none;
      border: 2.5px solid var(--ctk-panel-ink, #1a1725);
      border-radius: var(--ctk-radius-pill, 999px);
      background: var(--ctk-bg-soft, #ffffff);
      transition: background 0.15s ease;
    }
    .thumb {
      position: absolute;
      top: 2px;
      left: 2px;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: var(--ctk-panel-ink, #1a1725);
      transition: transform 0.15s ease;
    }
    button[aria-checked='true'] .track {
      background: var(--accent, var(--ctk-accent, #7c5cff));
    }
    button[aria-checked='true'] .thumb {
      transform: translateX(24px);
      background: #ffffff;
    }
  `;

  static formAssociated = true;
  static shadowRootOptions = delegatingShadowRootOptions;

  @property() label = '';
  @property({ type: Boolean, reflect: true }) checked = false;
  @property({ type: Boolean, reflect: true }) disabled = false;
  /** Field name submitted with the owning form. */
  @property() name = '';
  /** Submitted value when on. */
  @property() value = 'on';

  @state() private _formDisabled = false;

  #internals = this.attachInternals();

  updated() {
    this.#internals.setFormValue(this.checked ? this.value : null, this.checked ? 'on' : 'off');
  }

  /**
   * `checked` reflects to the attribute, so the attribute no longer holds the
   * markup default once the user toggles. Remember it on first connect.
   */
  #defaultChecked: boolean | null = null;

  connectedCallback() {
    super.connectedCallback();
    this.#defaultChecked ??= this.hasAttribute('checked');
  }

  formResetCallback() {
    this.checked = this.#defaultChecked ?? false;
  }

  formDisabledCallback(disabled: boolean) {
    this._formDisabled = disabled;
    rerenderAfterUpdate(this);
  }

  formStateRestoreCallback(state: string | File | FormData | null) {
    this.checked = state === 'on';
  }

  render() {
    return html`
      <button
        type="button"
        role="switch"
        aria-checked=${this.checked ? 'true' : 'false'}
        ?disabled=${this.disabled || this._formDisabled}
        @click=${this.#toggle}
      >
        <span class="track"><span class="thumb"></span></span>
        <slot>${this.label}</slot>
      </button>
    `;
  }

  #toggle() {
    if (this.disabled || this._formDisabled) return;
    this.checked = !this.checked;
    this.dispatchEvent(
      new CustomEvent('ctk-change', { detail: { checked: this.checked }, bubbles: true, composed: true }),
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ctk-switch': CtkSwitch;
  }
}
