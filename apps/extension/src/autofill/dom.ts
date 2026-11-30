/** Helpers that write into a page the way a person typing would, so frameworks such as React notice. */

type FormElement = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

export function isFormElement(el: Element): el is FormElement {
  return ['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName);
}

export function isEditable(el: FormElement): boolean {
  return !el.disabled && !(('readOnly' in el) && el.readOnly);
}

export function hasValue(el: FormElement): boolean {
  if (el.tagName === 'SELECT') {
    const selected = (el as HTMLSelectElement).selectedOptions[0];
    return !!selected && selected.value.trim() !== '';
  }
  return el.value.trim() !== '';
}

function fire(el: Element, types: string[]): void {
  const view = el.ownerDocument.defaultView!;
  for (const type of types) {
    el.dispatchEvent(new view.Event(type, { bubbles: true }));
  }
}

/** Leave the field the way a person tabbing out would, so "on blur" checks run exactly once. */
function leave(el: HTMLElement): void {
  if (el.ownerDocument.activeElement === el) el.blur();
  else fire(el, ['blur']);
}

/** Set a text value through the native setter, then tell the page. */
export function setTextValue(el: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  const view = el.ownerDocument.defaultView!;
  const proto = el.tagName === 'TEXTAREA' ? view.HTMLTextAreaElement.prototype : view.HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  el.focus();
  if (setter) setter.call(el, value);
  else el.value = value;
  fire(el, ['input', 'change']);
  leave(el);
}

const norm = (text: string) => text.trim().toLowerCase();

/** Find the option for a value: exact value, then exact text, then text that starts with it. */
export function findOption(select: HTMLSelectElement, value: string): HTMLOptionElement | undefined {
  const wanted = norm(value);
  const options = Array.from(select.options);
  return (
    options.find((o) => norm(o.value) === wanted) ??
    options.find((o) => norm(o.text) === wanted) ??
    options.find((o) => wanted.length >= 2 && norm(o.text).startsWith(wanted))
  );
}

export function setSelectValue(select: HTMLSelectElement, option: HTMLOptionElement): void {
  select.focus();
  select.value = option.value;
  option.selected = true;
  fire(select, ['input', 'change']);
  leave(select);
}

/** Pick the radio whose value or label matches. */
export function findRadio(radios: HTMLInputElement[], value: string): HTMLInputElement | undefined {
  const wanted = norm(value);
  const labelOf = (radio: HTMLInputElement) => {
    const byFor = radio.id
      ? Array.from(radio.ownerDocument.querySelectorAll('label')).find((l) => l.htmlFor === radio.id)
      : undefined;
    return norm((byFor ?? radio.closest('label'))?.textContent ?? '');
  };
  return radios.find((r) => norm(r.value) === wanted) ?? radios.find((r) => labelOf(r) === wanted);
}

export function checkRadio(radio: HTMLInputElement): void {
  radio.focus();
  radio.checked = true;
  fire(radio, ['click', 'input', 'change']);
}
