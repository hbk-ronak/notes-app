const CACHE_NAME = 'chat-note-taker-v16';
const urlsToCache = [
  './',
  './index.html',
  './src/assets/css/styles.css',
  './src/assets/js/app.js',
  './src/assets/js/config.js',
  './src/assets/js/utils.js',
  './src/assets/js/models/index.js',
  './src/assets/js/models/User.js',
  './src/assets/js/models/Thread.js',
  './src/assets/js/models/Message.js',
  './src/assets/js/services/StateService.js',
  './src/assets/js/services/UIService.js',
  './src/assets/js/services/EventService.js',
  './src/assets/js/services/database/IDatabaseService.js',
  './src/assets/js/services/database/IndexedDBService.js',
  './src/assets/js/services/database/LocalStorageService.js',
  './src/assets/js/services/database/FirebaseService.js',
  './src/assets/js/services/database/DatabaseAdapter.js',
  './src/assets/js/services/database/DatabaseFactory.js',
  './manifest.json',
  './src/assets/icons/icon-192.png',
  './src/assets/icons/icon-512.png'
];

// Install service worker and cache assets
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Opened cache');
        return cache.addAll(urlsToCache);
      })
  );
});

// Fetch from cache first, fallback to network
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // Cache hit - return response
        if (response) {
          return response;
        }
        return fetch(event.request).catch(() => {
          // Return a fallback for navigation requests
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
        });
      }
    )
  );
});

// Update service worker
self.addEventListener('activate', (event) => {
  event.waitUntil(
    clients.claim().then(() => {
      const cacheWhitelist = [CACHE_NAME];
      return caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheWhitelist.indexOf(cacheName) === -1) {
              return caches.delete(cacheName);
            }
          })
        );
      });
    })
  );
});

