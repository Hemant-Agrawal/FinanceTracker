// Lets the app open and take new entries without a connection. Only there after someone turned that on under Settings,
// because it keeps account names, balances and categories on the device. Turning it off or logging out deletes them.

const APP = 'app-v1';
const DATA = 'data-v1';
const MOST_FILES = 80;
/** A server at home that cannot be reached often gives no answer at all. */
const PATIENCE_MS = 4000;

/** What the form for adding money needs. Everything else is only shown with a connection. */
const KEPT = [/^\/api\/me$/, /^\/api\/accounts\?space=all$/, /^\/api\/spaces\/[\w-]+\/categories$/];
const isKept = url => KEPT.some(pattern => pattern.test(url.pathname + url.search));

/** The page, and every file it names. File names change with their content, so these never go stale. */
async function savePage(response) {
  const cache = await caches.open(APP);
  const html = await response.clone().text();
  await cache.put('/', response);
  const files = [...html.matchAll(/(?:src|href)="(\/[^"]+\.(?:js|css|svg|webmanifest))"/g)].map(match => match[1]);
  for (const file of files) {
    if (await cache.match(file)) continue;
    const found = await fetch(file);
    if (!found.ok) continue;
    if (file.endsWith('.css')) {
      const css = await found.clone().text();
      // Only Latin. The other script is loaded when it is needed.
      for (const [, font] of css.matchAll(/url\((\/assets\/[^)]*latin-wght[^)]*\.woff2)\)/g)) {
        if (!(await cache.match(font))) await cache.add(font).catch(() => {});
      }
    }
    await cache.put(file, found);
  }
  const all = await cache.keys();
  for (const old of all.slice(0, Math.max(0, all.length - MOST_FILES))) await cache.delete(old);
}

/** The newest from the server. When it fails or takes long, what was saved, if there is anything. */
async function newestOrSaved(request, savedAs, onAnswer) {
  const answer = fetch(request).then(response => {
    onAnswer(response);
    // A proxy that says the server is gone.
    return response.status > 501 ? Promise.reject(new Error('Not reachable')) : response;
  });
  const late = new Promise((_, reject) => setTimeout(reject, PATIENCE_MS));
  try {
    return await Promise.race([answer, late]);
  } catch {
    return (await caches.match(savedAs)) ?? answer.catch(() => Response.error());
  }
}

self.addEventListener('install', event => {
  event.waitUntil(
    fetch('/')
      .then(savePage)
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches
      .keys()
      .then(names => Promise.all(names.filter(name => name !== APP && name !== DATA).map(name => caches.delete(name))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Downloads are opened like pages, but are not one.
  if (request.mode === 'navigate' && !url.pathname.startsWith('/api/')) {
    event.respondWith(
      newestOrSaved(request, '/', response => {
        const isPage = response.ok && response.headers.get('content-type')?.startsWith('text/html');
        if (isPage) event.waitUntil(savePage(response.clone()));
      })
    );
  } else if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then(
        saved =>
          saved ??
          fetch(request).then(response => {
            if (response.ok) {
              const copy = response.clone();
              event.waitUntil(caches.open(APP).then(cache => cache.put(request, copy)));
            }
            return response;
          })
      )
    );
  } else if (isKept(url)) {
    // Always the newest while there is a connection.
    event.respondWith(
      newestOrSaved(request, request, response => {
        const copy = response.clone();
        if (response.ok) event.waitUntil(caches.open(DATA).then(cache => cache.put(request, copy)));
        // Logged out, blocked or removed. Then nothing about the person stays here.
        else if (response.status === 401) event.waitUntil(caches.delete(DATA));
      })
    );
  }
});
