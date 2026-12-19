import { LitElement, css, html } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { Anchor, anchoredStyles } from '../anchor.js';
import { setPresence } from '../motion.js';
import { baseStyles } from '../shared-styles.js';

export type CtkTooltipPlacement = 'top' | 'bottom';

/**
 * `<ctk-tooltip>` — a short hint shown on hover or keyboard focus of its
 * content. Wrap a single focusable element (button, link, input).
 *
 * The bubble is linked to the trigger via `aria-describedby`, so screen
 * readers announce the text too. Escape hides it.
 *
 * @slot - The element that triggers the tooltip.
 */
@customElement('ctk-tooltip')
export class CtkTooltip extends LitElement {
  static styles = css`
    ${baseStyles}
    ${anchoredStyles}
    :host {
      display: inline-block;
      max-width: 100%;
      font-family: var(--ctk-font-body, 'Poppins', sans-serif);
    }
    [hidden] {
      display: none !important;
    }
    .target {
      display: inline-block;
      max-width: 100%;
    }
    .bubble {
      width: max-content;
      max-width: min(240px, 70vw);
      padding: 6px 10px;
      border: 2px solid var(--ctk-panel-ink, #1a1725);
      border-radius: var(--ctk-radius-card, 6px);
      background: var(--ctk-panel-ink, #1a1725);
      color: var(--ctk-bg-soft, #ffffff);
      font-size: 0.78rem;
      font-weight: 600;
      line-height: 1.35;
      text-align: center;
      white-space: normal;
      pointer-events: none;
    }
  `;

  @property({ reflect: true }) placement: CtkTooltipPlacement = 'top';
  @property() text = '';
  @property({ type: Number, attribute: 'delay' }) delay = 150;

  @state() private visible = false;
  #timer?: number;
  #id = `ctk-tooltip-${Math.random().toString(36).slice(2, 9)}`;

  connectedCallback() {
    super.connectedCallback();
    this.addEventListener('pointerenter', this.#show);
    this.addEventListener('pointerleave', this.#hide);
    this.addEventListener('focusin', this.#show);
    this.addEventListener('focusout', this.#hide);
    this.addEventListener('keydown', this.#onKey);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener('pointerenter', this.#show);
    this.removeEventListener('pointerleave', this.#hide);
    this.removeEventListener('focusin', this.#show);
    this.removeEventListener('focusout', this.#hide);
    this.removeEventListener('keydown', this.#onKey);
    window.clearTimeout(this.#timer);
    this.#anchor?.closed();
  }

  #anchor?: Anchor;

  firstUpdated() {
    this.#connectAnchor();
  }

  #connectAnchor() {
    this.#anchor?.closed();
    this.#anchor = new Anchor({ placement: this.placement, gap: 8 });
    this.#anchor.connect(
      this.renderRoot.querySelector<HTMLElement>('.target'),
      this.renderRoot.querySelector<HTMLElement>('.bubble'),
    );
  }

  updated(changed: Map<string, unknown>) {
    if (changed.has('placement') && changed.get('placement') !== undefined) this.#connectAnchor();
    if (changed.has('visible')) {
      setPresence(this.renderRoot.querySelector<HTMLElement>('.bubble'), this.visible);
      if (this.visible) this.#anchor?.opened();
      else this.#anchor?.closed();
    }
  }

  #show = () => {
    window.clearTimeout(this.#timer);
    this.#timer = window.setTimeout(() => (this.visible = true), this.delay);
  };

  #hide = () => {
    window.clearTimeout(this.#timer);
    this.visible = false;
  };

  #onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') this.#hide();
  };

  render() {
    return html`
      <span class="target"><slot aria-describedby=${this.#id}></slot></span>
      <span id=${this.#id} role="tooltip" class="bubble anchored place-${this.placement}" popover="manual" hidden>
        ${this.text}
      </span>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ctk-tooltip': CtkTooltip;
  }
}
