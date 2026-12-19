import { LitElement, css, html } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { baseStyles } from '../shared-styles.js';

const STORAGE_KEY = 'ctk-ui-theme';

type Scheme = 'light' | 'dark';

const systemQuery = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;

const systemScheme = (): Scheme => (systemQuery()?.matches ? 'dark' : 'light');

function readStored(): Scheme | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === 'light' || v === 'dark' ? v : null;
  } catch {
    return null; // storage unavailable: follow the system
  }
}

/**
 * `<ctk-theme-toggle>` — a tiny Card: same halftone-shadow technique,
 * scaled down, pill-shaped. A two-state toggle that switches to the opposite
 * of the theme on screen.
 *
 * - With nothing stored the page follows the OS preference (no
 *   `data-ctk-theme` attribute).
 * - Switching away from the OS preference stores it (`localStorage`) and sets
 *   `data-ctk-theme` on `<html>`.
 * - Switching back to match the OS preference removes both, so the page
 *   follows the OS again. A stored choice is kept even if the OS later
 *   changes to match it.
 *
 * Other tabs stay in sync. Set `target="self"` to instead set the attribute
 * on this element's own parent, for isolated demos (e.g. inside Storybook).
 *
 * @fires ctk-theme-change - detail: `{ theme: 'light' | 'dark', override: boolean }`
 */
@customElement('ctk-theme-toggle')
export class CtkThemeToggle extends LitElement {
  static styles = css`
    ${baseStyles}
    :host {
      display: inline-block;
      position: relative;
      max-width: 100%;
      font-family: var(--ctk-font-body, 'Poppins', sans-serif);
    }
    .shadow {
      position: absolute;
      inset: 0;
      transform: translate(5px, 5px);
      background-image: radial-gradient(var(--ctk-dot-color, rgba(26, 23, 37, 0.55)) 1.3px, transparent 1.5px);
      background-size: 6px 6px;
      border-radius: var(--ctk-radius-pill, 999px);
    }
    button {
      all: unset;
      box-sizing: border-box;
      position: relative;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-weight: 700;
      font-size: 0.86rem;
      color: var(--ctk-ink, #2b2740);
      background: var(--ctk-bg-soft, #ffffff);
      border: 2.5px solid var(--ctk-panel-ink, #1a1725);
      border-radius: var(--ctk-radius-pill, 999px);
      padding: 8px 16px;
      cursor: pointer;
    }
  `;

  /** Where to flip the theme attribute: `html` (default, affects the
   * whole page) or `self` (this element's parent, for isolated previews). */
  @property() target: 'html' | 'self' = 'html';

  /** Stored override, or null when following the system. */
  @state() private _override: Scheme | null = null;
  @state() private _system: Scheme = 'light';

  /** The scheme on screen right now. */
  get theme(): Scheme {
    return this._override ?? this._system;
  }

  connectedCallback() {
    super.connectedCallback();
    this._system = systemScheme();
    this._override = readStored();
    this.#apply();
    systemQuery()?.addEventListener('change', this.#onSystemChange);
    window.addEventListener('storage', this.#onStorage);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    systemQuery()?.removeEventListener('change', this.#onSystemChange);
    window.removeEventListener('storage', this.#onStorage);
  }

  render() {
    const next = this.theme === 'dark' ? 'light' : 'dark';
    return html`
      <div class="shadow"></div>
      <button type="button" @click=${this.#toggle} aria-label=${`Switch to ${next} theme`}>
        <span aria-hidden="true">${next === 'light' ? '☀️' : '🌙'}</span>
        <span aria-hidden="true">${next === 'light' ? 'Light' : 'Dark'}</span>
      </button>
    `;
  }

  #toggle() {
    const target: Scheme = this.theme === 'dark' ? 'light' : 'dark';
    // Only store a choice that differs from the system; choosing the system's
    // own scheme undoes the override so the page follows the OS again.
    this._override = target === this._system ? null : target;
    try {
      if (this._override) localStorage.setItem(STORAGE_KEY, this._override);
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore — theme still applies for this session */
    }
    this.#apply();
    this.dispatchEvent(
      new CustomEvent('ctk-theme-change', {
        detail: { theme: this.theme, override: this._override !== null },
        bubbles: true,
        composed: true,
      }),
    );
  }

  #onSystemChange = () => {
    // Re-render the label; a stored override is kept as is.
    this._system = systemScheme();
  };

  #onStorage = (e: StorageEvent) => {
    if (e.key !== null && e.key !== STORAGE_KEY) return;
    this._override = readStored();
    this.#apply();
  };

  #apply() {
    const el = this.target === 'self' ? (this.parentElement ?? document.documentElement) : document.documentElement;
    if (this._override) el.setAttribute('data-ctk-theme', this._override);
    else el.removeAttribute('data-ctk-theme');
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ctk-theme-toggle': CtkThemeToggle;
  }
}
