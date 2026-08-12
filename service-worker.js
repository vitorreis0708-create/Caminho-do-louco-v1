// ====== Caminho do Louco - Service Worker ======
// Estratégia: cache-first para o app shell (funciona 100% offline, já que
// todo o jogo roda no cliente com localStorage). Atualiza o cache quando
// uma nova versão é publicada (mude CACHE_VERSION para forçar update).

const CACHE_VERSION = 'v1';
const CACHE_NAME = `caminho-do-louco-${CACHE_VERSION}`;

const APP_SHELL = [
  './',
  './index.html',
  './style.css',
  './config.js',
  './game.js',
  './notifications.js',
  './ui.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
];

// ---------- INSTALL: pré-cache do app shell ----------
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

// ---------- ACTIVATE: limpa caches antigos ----------
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('caminho-do-louco-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

// ---------- FETCH: cache-first, com fallback de rede e atualização em segundo plano ----------
self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Só trata requisições GET do mesmo domínio
  if (request.method !== 'GET' || !request.url.startsWith(self.location.origin)) {
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => cached || caches.match('./index.html'));

      // Retorna o cache imediatamente se existir (rápido), atualiza em segundo plano.
      return cached || networkFetch;
    })
  );
});
