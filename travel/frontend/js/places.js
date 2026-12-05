const Places = {

  currentCity: '',
  currentCategory: 'restaurant',

  /**
   * Load places for the selected destination.
   *
   * IMPORTANT:
   * - No hardcoded Goa fallback
   * - Destination must come from the caller
   * - Supports URL destination when no city is supplied
   */
  async load(
    city = this.currentCity,
    category = this.currentCategory
  ) {

    // --------------------------------------------------
    // 1. Clean incoming values
    // --------------------------------------------------

    city = String(city || '').trim();
    category = String(category || 'restaurant').trim();

    // --------------------------------------------------
    // 2. If city is empty, try URL parameters
    // --------------------------------------------------

    if (!city && typeof window !== 'undefined') {

      try {

        const params =
          new URLSearchParams(window.location.search);

        city =
          params.get('destination') ||
          params.get('to') ||
          '';

        city = String(city).trim();

      } catch (error) {

        console.warn(
          '[Places] Could not read URL destination:',
          error
        );

      }

    }

    // --------------------------------------------------
    // 3. Try active itinerary request
    // --------------------------------------------------

    if (!city && typeof localStorage !== 'undefined') {

      try {

        const saved =
          localStorage.getItem(
            'st_active_itinerary_request'
          );

        if (saved) {

          const request =
            JSON.parse(saved);

          city =
            request.destination ||
            request.to ||
            '';

          city = String(city).trim();

        }

      } catch (error) {

        console.warn(
          '[Places] Could not read saved itinerary:',
          error
        );

      }

    }

    // --------------------------------------------------
    // 4. Never use Goa as a fallback
    // --------------------------------------------------

    if (!city) {

      console.error(
        '[Places] No destination was provided.'
      );

      const container =
        document.getElementById('placesList');

      if (container) {

        container.innerHTML = `
          <div style="
            padding:25px;
            text-align:center;
            color:var(--text-muted);
          ">
            <i class="fas fa-map-marker-alt"></i>

            <div style="
              margin-top:8px;
              font-weight:700;
            ">
              Destination not selected.
            </div>

            <div style="
              margin-top:6px;
              font-size:0.8rem;
            ">
              Please select a destination first.
            </div>
          </div>
        `;

      }

      return;
    }

    // --------------------------------------------------
    // 5. Save current state
    // --------------------------------------------------

    this.currentCity = city;
    this.currentCategory = category;

    console.log(
      '[Places] Loading destination:',
      city
    );

    console.log(
      '[Places] Category:',
      category
    );

    // --------------------------------------------------
    // 6. Find container
    // --------------------------------------------------

    const container =
      document.getElementById('placesList');

    if (!container) {

      console.error(
        '[Places] placesList element not found'
      );

      return;
    }

    // --------------------------------------------------
    // 7. Loading UI
    // --------------------------------------------------

    container.innerHTML = `
      <div style="
        padding:30px;
        text-align:center;
        color:var(--text-muted);
      ">
        <i class="fas fa-spinner fa-spin"></i>

        <div style="
          margin-top:8px;
        ">
          Loading places in
          <strong>${this.escape(city)}</strong>...
        </div>
      </div>
    `;

    // --------------------------------------------------
    // 8. Build API URL
    // --------------------------------------------------

    const url =
      `${location.protocol}//${location.hostname}:5000/api/places/${encodeURIComponent(city)}` +
      `?category=${encodeURIComponent(category)}`;

    console.log(
      '[Places] Request:',
      url
    );

    try {

      // ------------------------------------------------
      // 9. API request
      // ------------------------------------------------

      const response =
        await fetch(url, {
          method: 'GET',
          headers: {
            'Accept': 'application/json'
          }
        });

      console.log(
        '[Places] Status:',
        response.status
      );

      // ------------------------------------------------
      // 10. Read response
      // ------------------------------------------------

      const text =
        await response.text();

      console.log(
        '[Places] Response:',
        text
      );

      // ------------------------------------------------
      // 11. Handle HTTP errors
      // ------------------------------------------------

      if (!response.ok) {

        throw new Error(
          `Places API failed: ${response.status} - ${text}`
        );

      }

      // ------------------------------------------------
      // 12. Parse JSON
      // ------------------------------------------------

      let data;

      try {

        data =
          JSON.parse(text);

      } catch (parseError) {

        throw new Error(
          'Places API returned invalid JSON.'
        );

      }

      // ------------------------------------------------
      // 13. Safety check
      // ------------------------------------------------

      if (!data || typeof data !== 'object') {

        throw new Error(
          'Invalid Places API response.'
        );

      }

      // ------------------------------------------------
      // 14. Check backend city
      // ------------------------------------------------

      if (
        data.city &&
        this.normalizeCity(data.city) !==
        this.normalizeCity(city)
      ) {

        console.warn(
          '[Places] Backend returned a different city:',
          data.city,
          'Expected:',
          city
        );

      }

      // ------------------------------------------------
      // 15. Render
      // ------------------------------------------------

      this.render(data);

    } catch (error) {

      console.error(
        '[Places] Full error:',
        error
      );

      // ------------------------------------------------
      // Error UI
      // ------------------------------------------------

      container.innerHTML = `
        <div style="
          padding:25px;
          text-align:center;
          color:#ef4444;
        ">

          <i class="fas fa-exclamation-circle"></i>

          <div style="
            margin-top:8px;
            font-weight:700;
          ">
            Unable to load nearby places.
          </div>

          <div style="
            margin-top:6px;
            font-size:0.75rem;
            color:var(--text-muted);
            word-break:break-word;
          ">
            ${this.escape(error.message)}
          </div>

          <button
            type="button"
            onclick="
              window.Places.load(
                window.Places.currentCity,
                window.Places.currentCategory
              )
            "
            style="
              margin-top:14px;
              padding:8px 14px;
              border:0;
              border-radius:8px;
              cursor:pointer;
            "
          >
            <i class="fas fa-redo"></i>
            Retry
          </button>

        </div>
      `;

    }

  },


  /**
   * Render places returned by backend
   */
  render(data) {

    const container =
      document.getElementById('placesList');

    if (!container) return;

    // --------------------------------------------------
    // Get places safely
    // --------------------------------------------------

    const places =
      Array.isArray(data.places)
        ? data.places
        : Array.isArray(data.items)
          ? data.items
          : [];

    // --------------------------------------------------
    // No places
    // --------------------------------------------------

    if (places.length === 0) {

      const city =
        data.city ||
        this.currentCity ||
        'this destination';

      container.innerHTML = `
        <div style="
          padding:25px;
          text-align:center;
          color:var(--text-muted);
        ">

          <i class="fas fa-map-marker-alt"></i>

          <div style="
            margin-top:8px;
            font-weight:700;
          ">
            No places found
          </div>

          <div style="
            margin-top:6px;
            font-size:0.8rem;
          ">
            No nearby
            ${this.escape(
              data.category ||
              this.currentCategory
            )}
            places were found in
            ${this.escape(city)}.
          </div>

        </div>
      `;

      return;
    }

    // --------------------------------------------------
    // Render cards
    // --------------------------------------------------

    container.innerHTML =
      places.map(place => {

        const name =
          place.name ||
          'Unnamed place';

        const address =
          place.address ||
          data.city ||
          this.currentCity ||
          '';

        const phone =
          place.phone ||
          '';

        const latitude =
          place.latitude ??
          place.lat ??
          null;

        const longitude =
          place.longitude ??
          place.lng ??
          null;

        // ----------------------------------------------
        // Google Maps URL
        // ----------------------------------------------

        let mapsUrl = '';

        if (
          latitude !== null &&
          longitude !== null &&
          latitude !== '' &&
          longitude !== ''
        ) {

          mapsUrl =
            `https://www.google.com/maps/dir/?api=1` +
            `&destination=${encodeURIComponent(
              latitude
            )},${encodeURIComponent(
              longitude
            )}`;

        } else {

          mapsUrl =
            `https://www.google.com/maps/search/?api=1` +
            `&query=${encodeURIComponent(
              `${name} ${address}`
            )}`;

        }

        // ----------------------------------------------
        // Card
        // ----------------------------------------------

        return `

          <div class="place-card">

            <div class="place-icon">
              ${this.getIcon(
                data.category ||
                this.currentCategory
              )}
            </div>

            <div class="place-info">

              <h4>
                ${this.escape(name)}
              </h4>

              <p>
                <i class="fas fa-map-marker-alt"></i>
                ${this.escape(address)}
              </p>

              ${
                phone
                  ? `
                    <p>
                      <i class="fas fa-phone"></i>
                      ${this.escape(phone)}
                    </p>
                  `
                  : ''
              }

              <div class="place-actions">

                <a
                  href="${this.escape(mapsUrl)}"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="place-direction"
                >
                  <i class="fas fa-directions"></i>
                  Directions
                </a>

              </div>

            </div>

          </div>

        `;

      }).join('');

  },


  /**
   * Get icon according to category
   */
  getIcon(category) {

    const icons = {

      restaurant: '🍽️',

      attraction: '🏛️',

      hotel: '🏨',

      hospital: '🏥',

      atm: '🏧',

      cafe: '☕',

      shopping: '🛍️',

      airport: '✈️',

      transport: '🚆'

    };

    return (
      icons[category] ||
      '📍'
    );

  },


  /**
   * Normalize city names for comparison
   */
  normalizeCity(value) {

    return String(value || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');

  },


  /**
   * Escape HTML
   */
  escape(value) {

    return String(value ?? '')

      .replace(/&/g, '&amp;')

      .replace(/</g, '&lt;')

      .replace(/>/g, '&gt;')

      .replace(/"/g, '&quot;')

      .replace(/'/g, '&#039;');

  }

};


// ------------------------------------------------------
// Make Places globally available
// ------------------------------------------------------

window.Places = Places;


// ------------------------------------------------------
// Optional automatic loading
//
// Only runs when the page explicitly provides a
// destination through URL/localStorage.
// NEVER defaults to Goa.
// ------------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {

  const container =
    document.getElementById('placesList');

  if (!container) return;

  let destination = '';

  // ----------------------------------------------
  // URL
  // ----------------------------------------------

  try {

    const params =
      new URLSearchParams(
        window.location.search
      );

    destination =
      params.get('destination') ||
      params.get('to') ||
      '';

  } catch (error) {

    console.warn(
      '[Places] URL parsing failed:',
      error
    );

  }

  // ----------------------------------------------
  // Active itinerary
  // ----------------------------------------------

  if (!destination) {

    try {

      const saved =
        localStorage.getItem(
          'st_active_itinerary_request'
        );

      if (saved) {

        const request =
          JSON.parse(saved);

        destination =
          request.destination ||
          request.to ||
          '';

      }

    } catch (error) {

      console.warn(
        '[Places] Saved itinerary parsing failed:',
        error
      );

    }

  }

  // On Planner, the destination may still be in the form and not yet saved
  // as an itinerary. Read the live field before reporting that none is available.
  if (!destination) {
    const plannerDestination = document.getElementById('pDest');
    if (plannerDestination && plannerDestination.value) {
      destination = plannerDestination.value;
    }
  }

  destination =
    String(destination || '').trim();

  // ----------------------------------------------
  // Only load if destination exists
  // ----------------------------------------------

  if (destination) {

    console.log(
      '[Places] Auto-loading destination:',
      destination
    );

    Places.load(
      destination,
      'restaurant'
    );

  } else {

    console.log(
      '[Places] No destination available. Waiting for planner.'
    );

  }

});