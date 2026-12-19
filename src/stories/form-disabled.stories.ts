import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, type LitElement } from 'lit';
import { expect, waitFor } from 'storybook/test';
import '../components/checkbox.js';
import '../components/number-field.js';
import '../components/radio.js';
import '../components/select.js';
import '../components/slider.js';
import '../components/switch.js';
import '../components/text-input.js';
import '../components/textarea.js';

/**
 * Regression checks: a field that starts `disabled` (e.g. while its data
 * loads) must become usable again once `disabled` goes back to false, and
 * the same for a `<fieldset disabled>` around it.
 */
const meta: Meta = {
  title: 'Tests/Form disabled',
  tags: ['!autodocs'],
};
export default meta;

type Story = StoryObj;

const OPTIONS = [
  { value: 'a', label: 'A' },
  { value: 'b', label: 'B' },
];

const TAGS = [
  'ctk-checkbox',
  'ctk-number-field',
  'ctk-radio',
  'ctk-select',
  'ctk-slider',
  'ctk-switch',
  'ctk-text-input',
  'ctk-textarea',
] as const;

function fields(root: HTMLElement): LitElement[] {
  return TAGS.map((tag) => {
    const el = root.querySelector<LitElement>(tag);
    if (!el) throw new Error(`${tag} not rendered`);
    return el;
  });
}

/** Inner controls of every field that are still `:disabled`, by tag name. */
function stuck(els: LitElement[]): string[] {
  return els
    .filter((el) => el.shadowRoot?.querySelector(':disabled'))
    .map((el) => el.localName);
}

function stillDisabled(els: LitElement[]): string[] {
  return els
    .filter((el) => !el.shadowRoot?.querySelector(':disabled'))
    .map((el) => el.localName);
}

async function settle(els: LitElement[]) {
  await Promise.all(els.map((el) => el.updateComplete));
}

const allFields = (disabled: boolean) => html`
  <ctk-checkbox label="Checkbox" ?disabled=${disabled}></ctk-checkbox>
  <ctk-number-field label="Number" ?disabled=${disabled}></ctk-number-field>
  <ctk-radio label="Radio" ?disabled=${disabled}></ctk-radio>
  <ctk-select label="Select" .options=${OPTIONS} ?disabled=${disabled}></ctk-select>
  <ctk-slider label="Slider" ?disabled=${disabled}></ctk-slider>
  <ctk-switch label="Switch" ?disabled=${disabled}></ctk-switch>
  <ctk-text-input label="Text" ?disabled=${disabled}></ctk-text-input>
  <ctk-textarea label="Textarea" ?disabled=${disabled}></ctk-textarea>
`;

export const ReEnableAfterDisabled: Story = {
  render: () => html`<div style="display:grid;gap:12px;max-width:320px;">${allFields(true)}</div>`,
  play: async ({ canvasElement }) => {
    const els = fields(canvasElement);
    await settle(els);
    await expect(stillDisabled(els)).toEqual([]);

    for (const el of els) (el as LitElement & { disabled: boolean }).disabled = false;
    await waitFor(() => expect(stuck(els)).toEqual([]));
  },
};

export const ReEnableFieldset: Story = {
  render: () => html`
    <form>
      <fieldset disabled style="display:grid;gap:12px;max-width:320px;">${allFields(false)}</fieldset>
    </form>
  `,
  play: async ({ canvasElement }) => {
    const els = fields(canvasElement);
    const fieldset = canvasElement.querySelector('fieldset')!;
    await settle(els);
    await waitFor(() => expect(stillDisabled(els)).toEqual([]));

    fieldset.disabled = false;
    await waitFor(() => expect(stuck(els)).toEqual([]));
  },
};
