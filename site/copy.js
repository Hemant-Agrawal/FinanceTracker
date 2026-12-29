// Browsers only allow copying on https and localhost. Without that, or without scripts, the button stays hidden.
for (const button of document.querySelectorAll('[data-copy]')) {
  if (!navigator.clipboard) break;
  button.hidden = false;
  button.addEventListener('click', async () => {
    const said = button.nextElementSibling;
    try {
      await navigator.clipboard.writeText(document.getElementById(button.dataset.copy).textContent.trim());
      said.textContent = 'Copied';
    } catch {
      said.textContent = 'Could not copy. Select the text instead.';
    }
    setTimeout(() => (said.textContent = ''), 4000);
  });
}
