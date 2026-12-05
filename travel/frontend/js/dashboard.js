// ============================================
// SMARTTRAVEL DASHBOARD
// REAL DATA VERSION
// ============================================

(function () {

  'use strict';

  console.log('[dashboard] dashboard.js loaded');


  // ============================================
  // GET LOCAL DATA
  // ============================================

  function getData(key) {

    try {

      const raw = localStorage.getItem(key);

      if (!raw) return [];

      const data = JSON.parse(raw);

      return Array.isArray(data) ? data : [];

    } catch (error) {

      console.warn(
        '[dashboard] Could not read:',
        key,
        error
      );

      return [];

    }

  }


  // ============================================
  // MONEY FORMAT
  // ============================================

  function money(value) {

    return (
      '₹' +
      Number(value || 0).toLocaleString('en-IN')
    );

  }


  // ============================================
  // LOAD REAL SERVER DATA
  // ============================================

  async function loadDashboardData() {

    try {

      if (
        window.API &&
        API.dashboard &&
        typeof API.dashboard.summary === 'function' &&
        localStorage.getItem('st_token')
      ) {

        const response =
          await API.dashboard.summary();

        if (response) {

          window.__dashboardSummary =
            response;

        }

      }

    } catch (error) {

      console.warn(
        '[dashboard] Server summary failed:',
        error.message
      );

    }

  }


  // ============================================
  // GET TRIPS
  // ============================================

  function getTrips() {

    try {

      if (
        window.Store &&
        typeof Store.getTrips === 'function'
      ) {

        const trips = Store.getTrips();

        if (Array.isArray(trips)) {
          return trips;
        }

      }

    } catch (error) {

      console.warn(
        '[dashboard] Store trips failed:',
        error
      );

    }


    return getData('st_trips');

  }


  // ============================================
  // GET EXPENSES
  // ============================================

  function getExpenses() {

    try {

      if (
        window.Store &&
        typeof Store.getExpenses === 'function'
      ) {

        const expenses =
          Store.getExpenses();

        if (Array.isArray(expenses)) {
          return expenses;
        }

      }

    } catch (error) {

      console.warn(
        '[dashboard] Store expenses failed:',
        error
      );

    }


    return getData('st_expenses');

  }


  // ============================================
  // KPI CARDS
  // ============================================

  function renderKPIs(
    trips,
    expenses,
    summary
  ) {

    const countries =
      summary?.kpis?.destinations ??
      new Set(
        trips
          .map(t => t.destination)
          .filter(Boolean)
      ).size;


    const completed =
      summary?.kpis?.completedTrips ??
      trips.filter(
        t =>
          String(t.status).toLowerCase() ===
          'completed'
      ).length;


    const spend =
      summary?.kpis?.totalSpent ??
      expenses.reduce(
        (sum, expense) =>
          sum +
          Number(expense.amount || 0),
        0
      );


    // --------------------------------
    // REAL DISTANCE ONLY
    // --------------------------------

    let distance = 0;

    trips.forEach(trip => {

      const value =
        Number(
          trip.distance ||
          trip.distanceKm ||
          trip.totalDistance ||
          0
        );

      if (Number.isFinite(value)) {
        distance += value;
      }

    });


    const countriesEl =
      document.getElementById(
        'kpiCountries'
      );

    const tripsEl =
      document.getElementById(
        'kpiTrips'
      );

    const distanceEl =
      document.getElementById(
        'kpiDistance'
      );

    const spendEl =
      document.getElementById(
        'kpiSpend'
      );


    if (countriesEl) {

      countriesEl.textContent =
        countries;

    }


    if (tripsEl) {

      tripsEl.textContent =
        completed;

    }


    if (distanceEl) {

      distanceEl.textContent =
        distance.toLocaleString('en-IN') +
        ' km';

    }


    if (spendEl) {

      spendEl.textContent =
        money(spend);

    }

  }


  // ============================================
  // UPCOMING TRIP
  // ============================================

  function renderUpcoming(trips) {

    const title =
      document.getElementById('utTitle');

    const sub =
      document.getElementById('utSub');

    const countdown =
      document.getElementById(
        'utCountdown'
      );


    if (!title) return;


    const upcoming =
      trips
        .filter(trip =>
          trip.status === 'upcoming' ||
          trip.status === 'planning'
        )
        .sort(
          (a, b) =>
            new Date(a.startDate || 0) -
            new Date(b.startDate || 0)
        )[0];


    if (!upcoming) {

      title.textContent =
        'No upcoming trips yet';


      if (sub) {

        sub.textContent =
          'Plan your next adventure to see it here.';

      }


      if (countdown) {
        countdown.innerHTML = '';
      }

      return;

    }


    title.textContent =
      upcoming.destination ||
      'Your Trip';


    if (sub) {

      sub.textContent =
        `${upcoming.startDate || ''} → ` +
        `${upcoming.endDate || ''} · ` +
        `${upcoming.travelers || 1} travelers`;

    }


    if (countdown) {

      const start =
        new Date(
          upcoming.startDate
        );

      const days =
        Math.max(
          0,
          Math.ceil(
            (
              start -
              new Date()
            ) /
            86400000
          )
        );


      countdown.innerHTML = `

        <div class="pr-countdown-cell">

          <div class="pr-countdown-num">
            ${days}
          </div>

          <div class="pr-countdown-lbl">
            Days
          </div>

        </div>

      `;

    }

  }


  // ============================================
  // RECENT TRIPS
  // ============================================

  function renderRecentTrips(trips) {

    const el =
      document.getElementById(
        'recentTrips'
      );


    if (!el) return;


    if (!trips.length) {

      el.innerHTML = `
        <div class="empty-state">
          No trips yet. Start planning your first trip.
        </div>
      `;

      return;

    }


    el.innerHTML =

      trips
        .slice(0, 4)
        .map(trip => `

          <div class="pr-imgcard">

            <div class="pr-imgcard-info">

              <h4>
                ${trip.destination || 'Trip'}
              </h4>

              <small>
                ${trip.travelers || 1}
                travelers ·
                ${trip.status || 'planning'}
              </small>

            </div>

            <div class="pr-imgcard-body">

              <strong>
                ${money(trip.budget || 0)}
              </strong>

            </div>

          </div>

        `)
        .join('');

  }


  // ============================================
  // BOOKINGS
  // ============================================

  function renderBookings() {

    const el =
      document.getElementById(
        'bookingList'
      );


    if (!el) return;


    const bookings =
      getData('st_bookings');


    if (!bookings.length) {

      el.innerHTML = `
        <div class="empty-state">
          No bookings yet.
        </div>
      `;

      return;

    }


    el.innerHTML =

      bookings
        .slice(0, 4)
        .map(booking => `

          <div style="
            display:flex;
            gap:12px;
            align-items:center;
            padding:12px 0;
            border-bottom:1px solid var(--border);
          ">

            <div style="flex:1">

              <strong>
                ${
                  booking.bookingType ||
                  booking.type ||
                  'Booking'
                }
              </strong>

              <div style="
                font-size:.75rem;
                color:var(--text-muted);
              ">

                ${booking.destination || ''}

              </div>

            </div>

            <strong>
              ${money(
                booking.price ??
                booking.amount ??
                0
              )}
            </strong>

          </div>

        `)
        .join('');

  }


  // ============================================
  // SPENDING — LAST 7 DAYS
  // ============================================

  function renderSpend() {

    const tag =
      document.getElementById(
        'weekSpendTag'
      );

    const bars =
      document.getElementById(
        'spendBars'
      );


    if (!tag || !bars) return;


    const expenses =
      getExpenses();


    const days = [];


    for (let i = 6; i >= 0; i--) {

      const d =
        new Date(
          Date.now() -
          i * 86400000
        );


      const key =
        d.toISOString()
          .split('T')[0];


      const total =
        expenses
          .filter(expense => {

            const date =
              expense.date ||
              expense.createdAt ||
              '';

            return date.startsWith(key);

          })
          .reduce(
            (sum, expense) =>
              sum +
              Number(
                expense.amount || 0
              ),
            0
          );


      days.push({

        key,

        label:
          d.toLocaleDateString(
            'en-IN',
            {
              weekday: 'short'
            }
          ).slice(0, 2),

        total

      });

    }


    const max =
      Math.max(
        ...days.map(
          day => day.total
        ),
        1
      );


    const weekTotal =
      days.reduce(
        (sum, day) =>
          sum + day.total,
        0
      );


    tag.textContent =
      money(weekTotal);


    bars.innerHTML =

      days
        .map(day => {

          const percent =
            Math.round(
              (day.total / max) *
              100
            );


          return `

            <div class="pr-bar">

              <div style="
                font-size:0.68rem;
                font-weight:700;
                color:var(--text-muted);
              ">

                ${
                  day.total
                    ? Math.round(
                        day.total / 1000
                      ) + 'k'
                    : ''
                }

              </div>


              <div
                class="pr-bar-fill"
                style="
                  height:${Math.max(
                    6,
                    percent
                  )}%;
                "
              ></div>


              <div class="pr-bar-label">
                ${day.label}
              </div>

            </div>

          `;

        })
        .join('');

  }


  // ============================================
  // BUDGET
  // ============================================

  function renderBudget(
    trips,
    summary
  ) {

    const active =
      trips.filter(trip =>
        trip.status === 'upcoming' ||
        trip.status === 'planning'
      );


    const budget =
      summary?.kpis?.totalBudget ??
      active.reduce(
        (sum, trip) =>
          sum +
          Number(trip.budget || 0),
        0
      );


    const spent =
      summary?.kpis?.totalSpent ??
      active.reduce(
        (sum, trip) =>
          sum +
          Number(trip.spent || 0),
        0
      );


    const percent =
      budget > 0
        ? Math.min(
            100,
            Math.round(
              (spent / budget) * 100
            )
          )
        : 0;


    const remaining =
      Math.max(
        0,
        budget - spent
      );


    const pct =
      document.getElementById(
        'donutPct'
      );

    const budgetEl =
      document.getElementById(
        'bdBudget'
      );

    const spentEl =
      document.getElementById(
        'bdSpent'
      );

    const leftEl =
      document.getElementById(
        'bdLeft'
      );

    const arc =
      document.getElementById(
        'donutArc'
      );


    if (pct) {
      pct.textContent =
        percent + '%';
    }


    if (budgetEl) {
      budgetEl.textContent =
        money(budget);
    }


    if (spentEl) {
      spentEl.textContent =
        money(spent);
    }


    if (leftEl) {
      leftEl.textContent =
        money(remaining);
    }


    if (arc) {

      const circumference =
        2 * Math.PI * 70;

      const offset =
        circumference -
        (percent / 100) *
        circumference;

      arc.style.strokeDashoffset =
        offset;

    }

  }


  // ============================================
  // GREETING
  // ============================================

  function renderGreeting() {

    const time =
      document.getElementById(
        'greetTime'
      );

    const name =
      document.getElementById(
        'greetName'
      );


    const hour =
      new Date().getHours();


    if (time) {

      time.textContent =
        hour < 12
          ? 'Good Morning'
          : hour < 17
          ? 'Good Afternoon'
          : hour < 21
          ? 'Good Evening'
          : 'Good Night';

    }


    if (name) {

      let user = {};

      try {

        user =
          JSON.parse(
            localStorage.getItem(
              'st_user'
            )
          ) || {};

      } catch (error) {
        user = {};
      }


      name.textContent =
        `Hello, ${user.name || 'Traveler'} 👋`;

    }

  }


  // ============================================
  // WEATHER
  // ============================================

  async function loadWeather() {

    const el =
      document.getElementById(
        'weatherWidget'
      );


    if (!el) return;


    if (!window.Weather) {

      console.warn(
        '[dashboard] Weather object not loaded'
      );

      return;

    }


    let city = '';


    try {

      const trips =
        getTrips();


      const upcoming =
        trips
          .filter(trip =>
            trip.status === 'upcoming' ||
            trip.status === 'planning'
          )
          .sort(
            (a, b) =>
              new Date(
                a.startDate || 0
              ) -
              new Date(
                b.startDate || 0
              )
          )[0];


      if (
        upcoming &&
        upcoming.destination
      ) {

        city =
          upcoming.destination;

      }

    } catch (error) {

      console.warn(
        '[dashboard] Could not detect city:',
        error
      );

    }


    try {

      if (!city) {
        el.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-muted);font-size:.85rem;"><i class="fas fa-cloud-sun" style="font-size:1.4rem;opacity:.5;display:block;margin-bottom:6px;"></i>Select or create a trip to see destination weather.</div>';
        return;
      }

      const weather =
        await Weather.current(city);


      if (!weather || weather.error) {

        el.innerHTML =
          Weather.widgetHTML(null);

        return;

      }


      let forecast = null;


      try {

        forecast =
          await Weather.forecast(
            city,
            5
          );

      } catch (error) {

        console.warn(
          '[dashboard] Forecast failed:',
          error
        );

      }


      el.innerHTML = `

        ${Weather.widgetHTML(weather)}

        <div style="
          display:flex;
          gap:8px;
          margin-top:16px;
          overflow-x:auto;
          padding-bottom:4px;
        ">

          ${Weather.forecastStripHTML(
            forecast
          )}

        </div>

      `;

    } catch (error) {

      console.error(
        '[dashboard] Weather failed:',
        error
      );

      el.innerHTML = `

        <div style="
          padding:20px;
          text-align:center;
          color:var(--text-muted);
        ">

          Weather unavailable

        </div>

      `;

    }

  }


  // ============================================
  // BOOT DASHBOARD
  // ============================================

  async function boot() {

    console.log(
      '[dashboard] booting'
    );


    // First get latest server data
    await loadDashboardData();


    // Then read local cache
    const trips =
      getTrips();

    const expenses =
      getExpenses();


    const summary =
      window.__dashboardSummary ||
      null;


    renderGreeting();


    renderKPIs(
      trips,
      expenses,
      summary
    );


    renderUpcoming(
      trips
    );


    renderRecentTrips(
      trips
    );


    renderBookings();


    renderSpend();


    renderBudget(
      trips,
      summary
    );


    loadWeather();


    console.log(
      '[dashboard] trips:',
      trips.length
    );


    console.log(
      '[dashboard] expenses:',
      expenses.length
    );

  }


  // ============================================
  // START
  // ============================================

  document.addEventListener(
    'DOMContentLoaded',
    boot
  );

})();