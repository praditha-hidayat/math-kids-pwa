const CACHE_NAME = 'bintang-kalibagi-v8';

const APP_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './styles/theme.css',
  './styles/main.css',
  './src/main.js',
  './src/data/coreFacts.js',
  './src/data/hints.js',
  './src/data/adventureStages.js',
  './src/lib/questionGen.js',
  './src/lib/storage.js',
  './src/lib/shareCard.js',
  './src/lib/audio.js',
  './src/views/home.js',
  './src/views/guide.js',
  './src/views/quiz.js',
  './src/views/adventure.js',
  './src/views/game.js',
  './src/views/games/common.js',
  './src/views/games/speedQuiz.js',
  './src/views/games/matching.js',
  './src/views/games/trueFalse.js',
  './src/views/games/missingNumber.js',
  './src/views/games/monsterBattle.js',
  './src/views/games/bubblePop.js',
  './src/views/games/survival.js',
  './src/views/games/cakeShare.js',
  './src/views/games/schulteTable.js',
  './src/views/games/stroopChallenge.js',
  './src/views/games/goNoGo.js',
  './src/views/games/memorySequence.js',
  './src/views/games/dualHandTap.js',
  './src/views/parent.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigation requests fall back to cached index.html for offline routing
  if (request.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html').then((cached) => {
        return (
          fetch(request)
            .then((response) => {
              if (response.ok) {
                const clone = response.clone();
                caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', clone));
              }
              return response;
            })
            .catch(() => cached)
        );
      })
    );
    return;
  }

  // Cache-first with background refresh (stale-while-revalidate)
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
