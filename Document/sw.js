// Offline support for the Letter Studio only (not for verify.html or the rest of the website)
const CACHE_PREFIX = 'yatramore-letter-studio-';
const CACHE_NAME = CACHE_PREFIX + 'v3';

const STUDIO_PAGE = new URL('./letter-studio.html', self.location).href;
const LOGO = new URL('./yatramore_logo_circular.png', self.location).href;
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;700&display=swap';
const LIBRARIES = [
    'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'
];
const SLOW_NETWORK_MS = 5000;

// Browsers refuse a saved page that came from a redirect (letter-studio.html -> letter-studio), so save a clean copy
async function cleanCopy(res) {
    if (!res.redirected) return res;
    return new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers: res.headers });
}

// Always asks the website if there is a newer version, and saves it
async function fetchAndSave(url) {
    const res = await fetch(url, { cache: 'no-cache', credentials: 'same-origin' });
    if (res.ok) {
        const page = await cleanCopy(res);
        try {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(url, page.clone());
        } catch (e) { /* device storage is full: the page still opens */ }
        return page;
    }
    return res;
}

self.addEventListener('install', (event) => {
    event.waitUntil((async () => {
        await Promise.allSettled([STUDIO_PAGE, LOGO, FONT_CSS, ...LIBRARIES].map(fetchAndSave));
        await self.skipWaiting();
    })());
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        // Delete only old caches of the Letter Studio, never those of other pages of the website
        const keys = await caches.keys();
        await Promise.all(keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map((k) => caches.delete(k)));
        await self.clients.claim();
    })());
});

// Newest version first; the saved copy if the internet is off or very slow
async function newestFirst(event, url) {
    const cache = await caches.open(CACHE_NAME);
    const saved = await cache.match(url);
    const fresh = fetchAndSave(url);
    event.waitUntil(fresh.catch(() => {}));
    if (!saved) return fresh;

    const slow = new Promise((resolve) => setTimeout(resolve, SLOW_NETWORK_MS, null));
    const res = await Promise.race([fresh.catch(() => null), slow]);
    // A server error (500...) must not replace a good saved copy
    return res && res.status < 500 ? res : saved.clone();
}

// Logo: show the saved one at once, and look for a new one in the background
async function savedThenRefresh(event, url) {
    const cache = await caches.open(CACHE_NAME);
    const saved = await cache.match(url);
    const fresh = fetchAndSave(url);
    event.waitUntil(fresh.catch(() => {}));
    return saved || fresh;
}

// Libraries and fonts never change at the same address: saved copy first
async function savedFirst(event) {
    const cache = await caches.open(CACHE_NAME);
    const saved = await cache.match(event.request.url);
    if (saved && !(saved.type === 'opaque' && event.request.mode === 'cors')) return saved;
    const res = await fetch(event.request);
    if (res.ok || res.type === 'opaque') event.waitUntil(cache.put(event.request.url, res.clone()).catch(() => {}));
    return res;
}

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);

    if (url.origin === self.location.origin) {
        // Works with and without ".html"
        const isStudio = req.mode === 'navigate' && /\/letter-studio(\.html)?\/?$/.test(url.pathname);
        if (isStudio) event.respondWith(newestFirst(event, STUDIO_PAGE));
        else if (url.origin + url.pathname === LOGO) event.respondWith(savedThenRefresh(event, LOGO));
        return;
    }

    if (LIBRARIES.includes(req.url) || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
        event.respondWith(savedFirst(event));
    }
    // Everything else (Google Apps Script, verify.html...) goes directly to the internet
});
