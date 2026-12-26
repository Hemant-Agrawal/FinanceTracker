// Set the theme before first paint so the page does not flash. Dark unless something else was chosen, like the sign-in page.
try {
  const saved = localStorage.getItem('look') ?? localStorage.getItem('theme');
  const isDeviceLight =
    localStorage.getItem('look') === 'device' && matchMedia('(prefers-color-scheme: light)').matches;
  document.documentElement.dataset.theme = saved === 'light' || isDeviceLight ? 'light' : 'dark';
} catch {
  document.documentElement.dataset.theme = 'dark';
}
