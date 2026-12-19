import { LitElement, type ReactiveElement } from 'lit';

/**
 * Shared plumbing for form-associated fields (`static formAssociated = true`).
 *
 * The real `<input>` lives in shadow DOM, so on its own it is not part of the
 * page's `<form>` and a page `<label for>` cannot reach it. Form association
 * makes the host labelable, submit its value with `name`, take part in
 * constraint validation, and lets Enter submit the form like a native field.
 */

/** Focusing the host (label click, `.focus()`) moves focus to the inner control. */
export const delegatingShadowRootOptions: ShadowRootInit = {
  ...LitElement.shadowRootOptions,
  delegatesFocus: true,
};

/**
 * Accessible name the page gave the host: its own `aria-label`, else the text
 * of every `<label for=host-id>` / wrapping `<label>`. Used on the inner control
 * when the field has no built-in `label`.
 */
export function hostLabelText(host: HTMLElement, internals: ElementInternals): string {
  const own = host.getAttribute('aria-label')?.trim();
  if (own) return own;
  return Array.from(internals.labels ?? [])
    .map((label) => label.textContent?.replace(/\s+/g, ' ').trim() ?? '')
    .filter(Boolean)
    .join(' ');
}

/** Mirror the inner control's constraint validation onto the host. */
export function syncValidity(
  internals: ElementInternals,
  control: HTMLInputElement | HTMLTextAreaElement | undefined | null,
  disabled: boolean,
) {
  if (!control || disabled || control.validity.valid) {
    internals.setValidity({});
    return;
  }
  internals.setValidity(control.validity, control.validationMessage, control);
}

/**
 * Enter in a single-line field submits the owning form (implicit submission),
 * which native inputs get for free. `requestSubmit()` runs validation and
 * fires `submit`. IME composition is left alone.
 */
export function submitOnEnter(event: KeyboardEvent, internals: ElementInternals) {
  if (event.key !== 'Enter' || event.isComposing || event.defaultPrevented) return;
  const form = internals.form;
  if (!form) return;
  event.preventDefault();
  form.requestSubmit();
}

/**
 * Call from `formDisabledCallback` after storing the new state.
 *
 * The browser also calls `formDisabledCallback` when Lit reflects the host's
 * own `disabled` attribute. That reflection runs inside `update()`, after
 * `render()` has already read the old state, and Lit clears every property
 * change made at that point. So going from `disabled` to enabled would leave
 * the inner control stuck disabled. Render once more after the update ends.
 */
export function rerenderAfterUpdate(host: ReactiveElement) {
  void host.updateComplete.then(() => host.requestUpdate());
}
