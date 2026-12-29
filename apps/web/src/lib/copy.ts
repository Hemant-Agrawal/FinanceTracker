/** Copies text. Browsers offer their own way only with HTTPS or on localhost, and many homes use neither. */
export async function copyText(text: string): Promise<void> {
  if ('clipboard' in navigator) return navigator.clipboard.writeText(text);
  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true;
  field.style.cssText = 'position:fixed;opacity:0';
  // An open dialog takes the focus back from anything outside of it.
  const parent = document.querySelector('[role=dialog]') ?? document.body;
  const before = document.activeElement;
  parent.append(field);
  field.select();
  // Old, but the only way here. Every browser still has it.
  const worked = document.execCommand('copy');
  field.remove();
  if (before instanceof HTMLElement) before.focus();
  if (!worked) throw new Error('Copying did not work. Select the text instead.');
}
