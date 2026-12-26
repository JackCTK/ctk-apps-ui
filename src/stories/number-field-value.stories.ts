import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent } from 'storybook/test';
import '../components/number-field.js';
import type { CtkNumberField } from '../components/number-field.js';

/**
 * Regression checks: the shown text must follow every `value` set from code,
 * also when it goes back to the number that was typed last, and must not
 * overwrite what the user is typing.
 */
const meta: Meta = {
  title: 'Tests/Number field value',
  tags: ['!autodocs'],
};
export default meta;

type Story = StoryObj;

function parts(root: HTMLElement) {
  const el = root.querySelector<CtkNumberField>('ctk-number-field')!;
  const input = el.shadowRoot!.querySelector('input')!;
  const changes: (number | null)[] = [];
  el.addEventListener('ctk-change', (e) => changes.push((e as CustomEvent<{ value: number | null }>).detail.value));
  const set = async (value: number | null) => {
    el.value = value;
    await el.updateComplete;
  };
  const type = async (text: string) => {
    await userEvent.type(input, text);
    await el.updateComplete;
  };
  const clear = () => type('{Backspace}'.repeat(input.value.length));
  return { el, input, changes, set, type, clear };
}

const field = (min?: number, max?: number) =>
  html`<ctk-number-field label="Amount" .min=${min} .max=${max}></ctk-number-field>`;

export const BackToTypedValue: Story = {
  render: () => field(),
  play: async ({ canvasElement }) => {
    const { el, input, changes, set, type } = parts(canvasElement);
    await type('5');
    await set(100);
    await expect(input.value).toBe('100');
    await set(5);
    await expect(input.value).toBe('5');

    changes.length = 0;
    await type('{Enter}');
    await expect(el.value).toBe(5);
    await expect(input.value).toBe('5');
    await expect(changes).toEqual([]);
  },
};

export const BackToEmpty: Story = {
  render: () => field(),
  play: async ({ canvasElement }) => {
    const { el, input, changes, set, type } = parts(canvasElement);
    await type('5{Backspace}');
    await expect(el.value).toBe(null);
    await set(7);
    await expect(input.value).toBe('7');
    await set(null);
    await expect(input.value).toBe('');

    changes.length = 0;
    await type('{Enter}');
    await expect(el.value).toBe(null);
    await expect(input.value).toBe('');
    await expect(changes).toEqual([]);
  },
};

export const ResetAfterCodeSetsValue: Story = {
  render: () => html`<form>${field()}</form>`,
  play: async ({ canvasElement }) => {
    const { el, input, set, type } = parts(canvasElement);
    await type('5{Backspace}');
    await set(7);
    canvasElement.querySelector('form')!.reset();
    await el.updateComplete;
    await expect(el.value).toBe(null);
    await expect(input.value).toBe('');
  },
};

/** The page writes every typed number back to `value`, as a Vue or React form does. */
export const KeepsUnfinishedText: Story = {
  render: () => field(),
  play: async ({ canvasElement }) => {
    const { el, input, set, type, clear } = parts(canvasElement);
    el.addEventListener('ctk-input', (e) => {
      el.value = (e as CustomEvent<{ value: number | null }>).detail.value;
    });
    await set(3);
    await clear();
    await type('1.');
    await expect(input.value).toBe('1.');
    await expect(el.value).toBe(1);
    await type('50');
    await expect(input.value).toBe('1.50');
    await expect(el.value).toBe(1.5);

    await clear();
    await type('-');
    await expect(input.value).toBe('-');
    await expect(el.value).toBe(null);
    await type('4');
    await expect(input.value).toBe('-4');
    await expect(el.value).toBe(-4);
  },
};

export const LimitsAndButtons: Story = {
  render: () => field(1, 12),
  play: async ({ canvasElement }) => {
    const { el, input, changes, set, type, clear } = parts(canvasElement);
    await set(11);
    const [less, more] = el.shadowRoot!.querySelectorAll('button');
    await userEvent.click(more);
    await el.updateComplete;
    await expect(input.value).toBe('12');
    await expect(more.disabled).toBe(true);
    await userEvent.click(less);
    await el.updateComplete;
    await expect(input.value).toBe('11');
    await expect(changes).toEqual([12, 11]);

    await clear();
    await type('99');
    await expect(input.value).toBe('99');
    await expect(el.value).toBe(99);
    await type('{Enter}');
    await expect(input.value).toBe('12');
    await expect(el.value).toBe(12);

    await clear();
    await type('0');
    // The simulated keyboard sends no change event when it leaves a shadow root.
    input.dispatchEvent(new Event('change'));
    await el.updateComplete;
    await expect(input.value).toBe('1');
    await expect(el.value).toBe(1);
  },
};
