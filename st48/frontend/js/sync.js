// js/sync.js
// ONE-WAY initial server sync only.
// Store remains responsible for create/update/delete API operations.
// This file does NOT override Auth or Store methods.

(function () {

  const API_BASE = `${location.protocol}//${location.hostname}:5000`;

  let loadingData = false;


  function delay(ms) {
    return new Promise(resolve => {
      setTimeout(resolve, ms);
    });
  }


  function isLoggedIn() {
    return !!localStorage.getItem('st_token');
  }


  async function api(method, path, body) {

    const headers = {
      'Content-Type': 'application/json'
    };

    const token = localStorage.getItem('st_token');

    if (token) {
      headers.Authorization = 'Bearer ' + token;
    }

    const response = await fetch(
      API_BASE + path,
      {
        method,
        headers,
        body:
          body === undefined
            ? undefined
            : JSON.stringify(body)
      }
    );


    const text = await response.text();

    let data = null;

    try {
      data = text
        ? JSON.parse(text)
        : null;
    } catch {
      data = {
        raw: text
      };
    }


    if (!response.ok) {

      const error = new Error(
        data?.error ||
        data?.message ||
        `HTTP ${response.status}`
      );

      error.status = response.status;

      throw error;
    }


    return data;
  }


  const SYNC_MAP = [

    {
      path: '/api/trips',
      key: 'st_trips',
      shape: response =>
        response?.trips ||
        response?.items ||
        []
    },

    {
      path: '/api/expenses',
      key: 'st_expenses',
      shape: response =>
        response?.expenses ||
        response?.items ||
        []
    },

    {
      path: '/api/bookings',
      key: 'st_bookings',
      shape: response =>
        response?.bookings ||
        response?.items ||
        []
    },

    {
      path: '/api/packing',
      key: 'st_packing_v2',
      shape: response =>
        response?.items ||
        []
    },

    {
      path: '/api/itinerary',
      key: 'st_itinerary',
      shape: response =>
        response?.items ||
        []
    },

    {
      path: '/api/favourites',
      key: 'st_favourites',
      shape: response =>
        response?.favourites ||
        response?.items ||
        []
    },

    {
      path: '/api/gallery',
      key: 'st_gallery_v2',
      shape: response =>
        response?.items ||
        []
    },

    {
      path: '/api/notes',
      key: 'st_notes_v2',
      shape: response =>
        response?.items ||
        []
    },

    {
      path: '/api/groups',
      key: 'st_groups',
      shape: response =>
        response?.groups ||
        response?.items ||
        []
    }

  ];


  window.loadAllData = async function loadAllData() {

    if (!isLoggedIn() || loadingData) {
      return;
    }

    loadingData = true;


    try {

      // -------------------------
      // SETTINGS
      // -------------------------

      try {

        const response =
          await api(
            'GET',
            '/api/user/settings'
          );

        if (response?.settings) {

          localStorage.setItem(
            'st_settings',
            JSON.stringify(
              response.settings
            )
          );

        }

      } catch (error) {

        console.warn(
          'Settings sync failed:',
          error.message
        );

      }


      // -------------------------
      // ALL DATA
      // -------------------------

      for (const item of SYNC_MAP) {

        try {

          const response =
            await api(
              'GET',
              item.path
            );

          const value =
            item.shape(response);


          // Do not destroy local data
          // if server returns something unexpected.

          if (Array.isArray(value)) {

            localStorage.setItem(
              item.key,
              JSON.stringify(value)
            );

          }

        } catch (error) {

          console.warn(
            `Sync failed for ${item.path}:`,
            error.message
          );

        }

        await delay(50);

      }


      // Tell pages that synchronization
      // has finished.

      window.dispatchEvent(
        new CustomEvent('sync:complete')
      );

    } finally {

      loadingData = false;

    }

  };


  // --------------------------------
  // Compatibility with older pages
  // --------------------------------

  window.Store = window.Store || {};


  if (
    !Store.loadTrips &&
    Store.fetchTrips
  ) {

    Store.loadTrips =
      Store.fetchTrips;

  }


  if (
    !Store.loadExpenses &&
    Store.fetchExpenses
  ) {

    Store.loadExpenses =
      Store.fetchExpenses;

  }


  // --------------------------------
  // Start sync after page loads
  // --------------------------------

  document.addEventListener(
    'DOMContentLoaded',
    () => {

      if (isLoggedIn()) {
        window.loadAllData();
      }

    }
  );

})();