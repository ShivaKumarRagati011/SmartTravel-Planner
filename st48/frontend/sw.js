const CACHE_NAME = 'smarttravel-emergency-v2';

const OFFLINE_ASSETS = [
  './emergency.html',
  './css/style.css',
  './css/premium.css',
  './css/dark-mode.css',
  './js/api.js',
  './js/storage.js',
  './js/main.js',
  './js/auth.js',
  './js/sync.js'
];

/* =========================================
   INSTALL SERVICE WORKER
========================================= */

self.addEventListener('install', event => {

  event.waitUntil(

    caches.open(CACHE_NAME)

      .then(cache => {

        console.log(
          'SmartTravel: Caching emergency assets...'
        );

        return cache.addAll(OFFLINE_ASSETS);

      })

      .then(() => {

        console.log(
          'SmartTravel: Emergency assets cached.'
        );

        return self.skipWaiting();

      })

      .catch(error => {

        console.error(
          'SmartTravel: Failed to cache emergency assets:',
          error
        );

      })

  );

});


/* =========================================
   ACTIVATE SERVICE WORKER
========================================= */

self.addEventListener('activate', event => {

  event.waitUntil(

    caches.keys()

      .then(cacheNames => {

        return Promise.all(

          cacheNames

            .filter(cacheName => {
              return cacheName !== CACHE_NAME;
            })

            .map(cacheName => {

              console.log(
                'SmartTravel: Removing old cache:',
                cacheName
              );

              return caches.delete(cacheName);

            })

        );

      })

      .then(() => {

        console.log(
          'SmartTravel: Service Worker activated.'
        );

        return self.clients.claim();

      })

  );

});


/* =========================================
   FETCH REQUESTS
========================================= */

self.addEventListener('fetch', event => {

  const request = event.request;


  event.respondWith(

    caches.match(request)

      .then(cachedResponse => {

        /*
         * 1. Return cached file if available
         */

        if (cachedResponse) {
          return cachedResponse;
        }


        /*
         * 2. Try the network
         */

        return fetch(request)

          .then(networkResponse => {

            return networkResponse;

          })

          .catch(() => {

            /*
             * 3. Network unavailable
             */

            /*
             * If this is a page navigation,
             * show Emergency Center.
             */

            if (request.mode === 'navigate') {

              return caches.match(
                './emergency.html'
              );

            }


            /*
             * For other resources,
             * return an offline response.
             */

            return new Response(

              JSON.stringify({
                offline: true,
                message: 'SmartTravel is offline.'
              }),

              {
                status: 503,

                statusText: 'Offline',

                headers: {
                  'Content-Type': 'application/json'
                }

              }

            );

          });

      })

  );

});


/* =========================================
   SERVICE WORKER MESSAGE HANDLER
========================================= */

self.addEventListener('message', event => {

  if (!event.data) {
    return;
  }


  if (
    event.data.type === 'SKIP_WAITING'
  ) {

    self.skipWaiting();

  }

});