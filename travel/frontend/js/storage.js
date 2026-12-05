// js/storage.js
// SmartTravel — single local/backend data store

window.Store = (function () {

  const KEY = {
    user: 'st_user',
    trips: 'st_trips',
    expenses: 'st_expenses',
    bookings: 'st_bookings',
    packing: 'st_packing_v2',
    itinerary: 'st_itinerary',
    favourites: 'st_favourites',
    gallery: 'st_gallery_v2',
    notes: 'st_notes_v2',
    groups: 'st_groups',
    settings: 'st_settings'
  };


  /* =====================================================
     BASIC LOCAL STORAGE
  ===================================================== */

  function read(key, fallback) {

    try {

      const value =
        JSON.parse(
          localStorage.getItem(key)
        );

      return value == null
        ? fallback
        : value;

    } catch {

      return fallback;

    }

  }


  function write(key, value) {

    try {

      localStorage.setItem(
        key,
        JSON.stringify(value)
      );

    } catch (error) {

      console.warn(
        'Storage write failed:',
        key,
        error
      );

    }

  }


  function hasToken() {

    return !!localStorage.getItem(
      'st_token'
    );

  }


  function getId(item) {

    if (!item) return '';

    return String(
      item._id ||
      item.id ||
      item.clientId ||
      ''
    );

  }


  function normalizeItem(item) {

    if (!item) return item;

    const id =
      item._id ||
      item.id ||
      item.clientId ||
      '';

    return {
      ...item,

      ...(id ? {
        id: String(id)
      } : {}),

      ...(id ? {
        _id: String(id)
      } : {})
    };

  }


  function normalizeList(list) {

    if (!Array.isArray(list)) {
      return [];
    }

    const result = [];
    const seen = new Set();

    for (const item of list) {

      const normalized =
        normalizeItem(item);

      const id =
        getId(normalized);

      /*
       * If the item has an ID, remove duplicates.
       */
      if (id) {

        if (seen.has(id)) {
          continue;
        }

        seen.add(id);

      }

      result.push(normalized);

    }

    return result;

  }


  /* =====================================================
     USER
  ===================================================== */

  function getUser() {

    return read(
      KEY.user,
      null
    );

  }


  function setUser(user) {

    write(
      KEY.user,
      user
    );

    if (
      window.App &&
      typeof App.updateUserUI ===
        'function'
    ) {

      App.updateUserUI();

    }

  }


  function saveUser(user) {

    setUser({

      ...(getUser() || {}),

      ...(user || {})

    });

  }


  /* =====================================================
     GENERIC COLLECTION
  ===================================================== */

  function makeList(
    localKey,
    endpoint
  ) {

    return {

      /* ---------------------------------
         LOCAL GET
      --------------------------------- */

      get() {

        return normalizeList(
          read(
            localKey,
            []
          )
        );

      },


      /* ---------------------------------
         LOCAL SET
      --------------------------------- */

      set(list) {

        write(
          localKey,
          normalizeList(list)
        );

      },


      /* ---------------------------------
         SERVER FETCH
      --------------------------------- */

      async fetch() {

        if (!hasToken()) {

          return this.get();

        }


        try {

          const response =
            await API.get(
              endpoint
            );


          const items =
            response?.items ||
            response?.trips ||
            response?.bookings ||
            response?.expenses ||
            response?.favourites ||
            response?.groups ||
            response?.data ||
            [];


          const normalized =
            normalizeList(items);


          this.set(normalized);


          return normalized;

        }

        catch (error) {

          console.warn(
            `Fetch ${endpoint} failed:`,
            error.message
          );


          return this.get();

        }

      },


      /* ---------------------------------
         ADD
      --------------------------------- */

      async add(item) {

        const input =
          normalizeItem({
            ...(item || {})
          });


        /*
         * IMPORTANT:
         *
         * Do NOT generate a fake Mongo-style ID
         * before sending the item to the backend.
         *
         * Backend should be the source of truth.
         */

        if (hasToken()) {

          try {

            const response =
              await API.post(
                endpoint,
                input
              );


            const saved =
              normalizeItem(

                response?.item ||
                response?.trip ||
                response?.booking ||
                response?.expense ||
                response?.favourite ||
                response?.group ||
                response?.data ||
                response

              );


            if (saved) {

              const list =
                this.get();


              const savedId =
                getId(saved);


              if (savedId) {

                const index =
                  list.findIndex(
                    existing =>
                      getId(existing) ===
                      savedId
                  );


                if (index >= 0) {

                  list[index] = saved;

                } else {

                  list.push(saved);

                }

              } else {

                list.push(saved);

              }


              this.set(list);


              return saved;

            }

          }

          catch (error) {

            console.warn(
              `Add ${endpoint} failed:`,
              error.message
            );


            /*
             * Do NOT silently create a fake
             * backend identity after an API failure.
             *
             * Caller receives the error.
             */
            throw error;

          }

        }


        /*
         * Offline/local-only mode.
         *
         * Only generate a local ID when there is
         * no authenticated backend session.
         */

        const localId =
          getId(input) ||
          (
            typeof Utils !== 'undefined' &&
            typeof Utils.uuid === 'function'
              ? Utils.uuid()
              : `local_${Date.now()}_${Math.random()
                  .toString(36)
                  .slice(2, 8)}`
          );


        const localItem =
          normalizeItem({
            ...input,
            id: localId,
            _id: localId
          });


        const local =
          this.get();


        local.push(
          localItem
        );


        this.set(local);


        return localItem;

      },


      /* ---------------------------------
         UPDATE
      --------------------------------- */

      async update(
        id,
        patch
      ) {

        const targetId =
          String(id || '');


        const list =
          this.get();


        const index =
          list.findIndex(
            item =>
              getId(item) ===
              targetId
          );


        if (index >= 0) {

          list[index] =
            normalizeItem({

              ...list[index],

              ...(patch || {})

            });


          this.set(list);

        }


        if (!hasToken()) {

          return (
            index >= 0
              ? list[index]
              : null
          );

        }


        try {

          const response =
            await API.patch(
              `${endpoint}/${encodeURIComponent(targetId)}`,
              patch || {}
            );


          const saved =
            normalizeItem(

              response?.item ||
              response?.trip ||
              response?.booking ||
              response?.expense ||
              response?.data ||
              response

            );


          if (saved) {

            const latest =
              this.get();


            const savedId =
              getId(saved);


            const savedIndex =
              latest.findIndex(
                item =>
                  getId(item) ===
                  savedId
              );


            if (savedIndex >= 0) {

              latest[savedIndex] =
                saved;

            }


            this.set(latest);


            return saved;

          }


          return (
            index >= 0
              ? list[index]
              : null
          );

        }

        catch (error) {

          console.warn(
            `Update ${endpoint} failed:`,
            error.message
          );


          throw error;

        }

      },


      /* ---------------------------------
         REMOVE
      --------------------------------- */

      async remove(id) {

        const targetId =
          String(id || '');


        const list =
          this.get().filter(
            item =>
              getId(item) !==
              targetId
          );


        this.set(list);


        if (!hasToken()) {

          return true;

        }


        try {

          await API.del(
            `${endpoint}/${encodeURIComponent(targetId)}`
          );

          return true;

        }

        catch (error) {

          console.warn(
            `Delete ${endpoint} failed:`,
            error.message
          );


          throw error;

        }

      },


      /* ---------------------------------
         REPLACE ALL
      --------------------------------- */

      async replaceAll(list) {

        const normalized =
          normalizeList(list);


        this.set(
          normalized
        );


        if (!hasToken()) {

          return normalized;

        }


        try {

          await API.put(
            endpoint,
            normalized
          );


          return normalized;

        }

        catch (error) {

          console.warn(
            `Replace ${endpoint} failed:`,
            error.message
          );


          throw error;

        }

      }

    };

  }


  /* =====================================================
     COLLECTIONS
  ===================================================== */

  const trips =
    makeList(
      KEY.trips,
      '/trips'
    );


  const expenses =
    makeList(
      KEY.expenses,
      '/expenses'
    );


  const bookings =
    makeList(
      KEY.bookings,
      '/bookings'
    );


  const packing =
    makeList(
      KEY.packing,
      '/packing'
    );


  const itinerary =
    makeList(
      KEY.itinerary,
      '/itinerary'
    );


  const favourites =
    makeList(
      KEY.favourites,
      '/favourites'
    );


  const gallery =
    makeList(
      KEY.gallery,
      '/gallery'
    );


  const notes =
    makeList(
      KEY.notes,
      '/notes'
    );


  const groups =
    makeList(
      KEY.groups,
      '/groups'
    );


  /* =====================================================
     PUBLIC STORE
  ===================================================== */

  return {

    KEY,


    /* =========================
       USER
    ========================= */

    getUser,

    setUser,

    saveUser,


    /* =========================
       TRIPS
    ========================= */

    getTrips: () =>
      trips.get(),

    setTrips: list =>
      trips.set(list),

    fetchTrips: () =>
      trips.fetch(),

    /*
     * Compatibility aliases.
     * Some older pages use loadTrips().
     */

    loadTrips: () =>
      trips.fetch(),

    addTrip: trip =>
      trips.add(trip),

    updateTrip: (
      id,
      patch
    ) =>
      trips.update(
        id,
        patch
      ),

    deleteTrip: id =>
      trips.remove(id),


    /* =========================
       EXPENSES
    ========================= */

    getExpenses: () =>
      expenses.get(),

    setExpenses: list =>
      expenses.set(list),

    fetchExpenses: () =>
      expenses.fetch(),

    loadExpenses: () =>
      expenses.fetch(),

    addExpense: expense =>
      expenses.add(expense),

    updateExpense: (
      id,
      patch
    ) =>
      expenses.update(
        id,
        patch
      ),

    deleteExpense: id =>
      expenses.remove(id),


    /*
     * Legacy function used by some
     * older expense pages.
     */
    updateExpenses:
      async list => {

        const newList =
          normalizeList(list);


        const oldList =
          expenses.get();


        const newIds =
          new Set(
            newList.map(
              item =>
                getId(item)
            )
          );


        /*
         * Delete records removed
         * from the supplied list.
         */

        for (
          const oldItem of oldList
        ) {

          const oldId =
            getId(oldItem);


          if (
            oldId &&
            !newIds.has(oldId)
          ) {

            try {

              await expenses.remove(
                oldId
              );

            }

            catch (error) {

              console.warn(
                'Expense delete failed:',
                error.message
              );

            }

          }

        }


        /*
         * Update or add records.
         */

        for (
          const item of newList
        ) {

          const id =
            getId(item);


          const existing =
            oldList.find(
              old =>
                getId(old) === id
            );


          try {

            if (existing && id) {

              await expenses.update(
                id,
                item
              );

            } else {

              await expenses.add(
                item
              );

            }

          }

          catch (error) {

            console.warn(
              'Expense save failed:',
              error.message
            );

          }

        }


        return expenses.get();

      },


    /* =========================
       BOOKINGS
    ========================= */

    getBookings: () =>
      bookings.get(),

    setBookings: list =>
      bookings.set(list),

    fetchBookings: () =>
      bookings.fetch(),

    addBooking: booking =>
      bookings.add(booking),

    updateBooking: (
      id,
      patch
    ) =>
      bookings.update(
        id,
        patch
      ),

    deleteBooking: id =>
      bookings.remove(id),


    /* =========================
       PACKING
    ========================= */

    getPacking: () =>
      packing.get(),

    setPacking: list =>
      packing.set(list),

    fetchPacking: () =>
      packing.fetch(),

    addPacking: item =>
      packing.add(item),

    updatePacking: (
      id,
      patch
    ) =>
      packing.update(
        id,
        patch
      ),

    deletePacking: id =>
      packing.remove(id),


    /* =========================
       ITINERARY
    ========================= */

    getItinerary: () =>
      itinerary.get(),

    setItinerary: list =>
      itinerary.set(list),

    fetchItinerary: () =>
      itinerary.fetch(),

    addItinerary: item =>
      itinerary.add(item),

    updateItinerary: (
      id,
      patch
    ) =>
      itinerary.update(
        id,
        patch
      ),

    deleteItinerary: id =>
      itinerary.remove(id),


    /* =========================
       FAVOURITES
    ========================= */

    getFavourites: () =>
      favourites.get(),

    setFavourites: list =>
      favourites.set(list),

    fetchFavourites: () =>
      favourites.fetch(),

    isFavourite(id) {

      const targetId =
        String(id || '');


      return favourites
        .get()
        .some(
          item =>
            getId(item) ===
            targetId
        );

    },


    async toggleFavourite(item) {

      const targetId =
        getId(item);


      const list =
        favourites.get();


      const index =
        list.findIndex(
          favourite =>
            getId(favourite) ===
            targetId
        );


      if (index >= 0) {

        await favourites.remove(
          targetId
        );

        return false;

      }


      await favourites.add({

        type:
          'destinations',

        ...(item || {})

      });


      return true;

    },


    /* =========================
       GALLERY
    ========================= */

    getGallery: () =>
      gallery.get(),

    setGallery: list =>
      gallery.set(list),

    fetchGallery: () =>
      gallery.fetch(),

    addGallery: item =>
      gallery.add(item),

    updateGallery: (
      id,
      patch
    ) =>
      gallery.update(
        id,
        patch
      ),

    deleteGallery: id =>
      gallery.remove(id),


    /* =========================
       NOTES
    ========================= */

    getNotes: () =>
      notes.get(),

    setNotes: list =>
      notes.set(list),

    fetchNotes: () =>
      notes.fetch(),

    addNote: item =>
      notes.add(item),

    updateNote: (
      id,
      patch
    ) =>
      notes.update(
        id,
        patch
      ),

    deleteNote: id =>
      notes.remove(id),


    /* =========================
       GROUPS
    ========================= */

    getGroups: () =>
      groups.get(),

    setGroups: list =>
      groups.set(list),

    fetchGroups: () =>
      groups.fetch(),

    addGroup: item =>
      groups.add(item),

    updateGroup: (
      id,
      patch
    ) =>
      groups.update(
        id,
        patch
      ),

    deleteGroup: id =>
      groups.remove(id),


    /* =========================
       SETTINGS
    ========================= */

    getSettings: () =>
      read(
        KEY.settings,
        {}
      ),

    saveSettings: settings =>
      write(
        KEY.settings,
        settings
      )

  };

})();