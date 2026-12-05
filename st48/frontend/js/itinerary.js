/* SmartTravel V4.8 - Dedicated Itinerary Page
   Planner -> itinerary.html -> this file owns the day-wise itinerary UI.
*/
(() => {
  'use strict';

  const API_BASE = `${location.protocol}//${location.hostname}:5000`;
  const params = new URLSearchParams(location.search);
  const esc = value => {
    const d = document.createElement('div');
    d.textContent = String(value ?? '');
    return d.innerHTML;
  };
  let savedRequest = {};
  try {
    savedRequest = JSON.parse(localStorage.getItem('st_active_itinerary_request') || '{}') || {};
  } catch (_) { savedRequest = {}; }
  const val = (key, fallback = '') => params.get(key) || String(savedRequest[key] ?? '') || fallback;
  const num = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;

  function daysBetween(start, end) {
    if (!start || !end) return 1;
    const a = new Date(`${start}T00:00:00`);
    const b = new Date(`${end}T00:00:00`);
    return Math.max(1, Math.ceil((b - a) / 86400000) + 1);
  }

  function formatDate(date) {
    if (!date) return '';
    const d = new Date(`${date}T00:00:00`);
    if (Number.isNaN(d.getTime())) return date;
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function activityIcon(text = '') {
    const t = String(text).toLowerCase();
    if (/airport|flight|train|station|transfer|return journey/.test(t)) return 'fa-plane-departure';
    if (/hotel|check-in|checkout|check out/.test(t)) return 'fa-hotel';
    if (/food|dinner|lunch|breakfast|restaurant|café|cafe/.test(t)) return 'fa-utensils';
    if (/shopping|market/.test(t)) return 'fa-bag-shopping';
    if (/museum|gallery/.test(t)) return 'fa-landmark';
    if (/beach|river|lake|scenic|park|garden/.test(t)) return 'fa-mountain-sun';
    return 'fa-location-dot';
  }

  function makeSegments(activity) {
    const parts = String(activity || '').split('→').map(x => x.trim()).filter(Boolean);
    if (!parts.length) return [];

    // Convert the backend route sequence into the requested three-part day UI.
    if (parts.length === 1) {
      return [{ period: 'Morning', icon: activityIcon(parts[0]), title: parts[0] },
              { period: 'Afternoon', icon: 'fa-map-location-dot', title: 'Explore the destination at your own pace' },
              { period: 'Evening', icon: 'fa-utensils', title: 'Local dinner and relaxed evening' }];
    }

    const chunks = [];
    const labels = ['Morning', 'Afternoon', 'Evening'];
    const buckets = [[], [], []];
    parts.forEach((part, index) => buckets[Math.min(2, Math.floor(index * 3 / parts.length))].push(part));

    buckets.forEach((bucket, index) => {
      if (bucket.length) {
        chunks.push({ period: labels[index], icon: activityIcon(bucket.join(' ')), title: bucket.join(' → ') });
      }
    });

    while (chunks.length < 3) {
      const period = labels[chunks.length];
      chunks.push({ period, icon: period === 'Evening' ? 'fa-utensils' : 'fa-compass', title: period === 'Evening' ? 'Local dinner / relaxed evening' : 'Free time for local exploration' });
    }
    return chunks.slice(0, 3);
  }

  function dayTitle(day, destination, international) {
    if (day === 1) return international ? `Arrival in ${destination}` : `Arrival & ${destination} orientation`;
    return `Explore ${destination}`;
  }

  function genericFallback({ destination, from, days, startDate, international, transport }) {
    return Array.from({ length: days }, (_, index) => {
      const last = index === days - 1;
      let activity;
      if (index === 0 && international) {
        activity = `${from} hotel → local transfer → airport → ${transport} to ${destination} → arrival transfer → ${destination} hotel check-in`;
      } else if (index === 0) {
        activity = `Arrive in ${destination} → local transfer → hotel check-in → destination orientation`;
      } else if (last && international) {
        activity = `Free time in ${destination} → hotel checkout → local transfer → ${destination} airport → return journey`;
      } else if (last) {
        activity = `Final sightseeing in ${destination} → shopping / free time → hotel checkout → departure preparation`;
      } else {
        activity = `Explore major attractions in ${destination} → local food experience → relaxed evening`;
      }
      const d = new Date(`${startDate}T00:00:00`);
      d.setDate(d.getDate() + index);
      return { day: index + 1, date: d.toISOString().slice(0, 10), activity };
    });
  }

  function render(data, state) {
    const itinerary = Array.isArray(data.itinerary) && data.itinerary.length
      ? data.itinerary
      : genericFallback(state);
    const attractions = Array.isArray(data.attractions) ? data.attractions : [];
    const options = Array.isArray(data.transport?.options) ? data.transport.options : [];
    const root = document.getElementById('pageContent');
    const selectedTransport = data.transport?.selected || data.transport?.recommended || state.transport || 'Compare';

    root.innerHTML = `
      <div class="itinerary-hero">
        <a class="itinerary-back" href="planner.html"><i class="fas fa-arrow-left"></i> Back to Planner</a>
        <div class="route-kicker">SMART TRAVEL ITINERARY</div>
        <h1 class="route-title">${esc(state.from)} <span>→</span> ${esc(state.destination)}</h1>
        <p class="route-subtitle">A dedicated day-by-day plan generated from your current trip details.</p>
        <div class="trip-meta">
          <span class="trip-pill"><i class="fas fa-calendar"></i> ${esc(formatDate(state.startDate))} → ${esc(formatDate(state.endDate))}</span>
          <span class="trip-pill"><i class="fas fa-users"></i> ${state.travelers} traveler${state.travelers > 1 ? 's' : ''}</span>
          <span class="trip-pill"><i class="fas fa-${data.international ? 'globe' : 'map-marker-alt'}"></i> ${data.international ? 'International' : 'Domestic'}</span>
          <span class="trip-pill"><i class="fas fa-route"></i> ${esc(data.recommendationType || 'Smart Trip')}</span>
        </div>
      </div>

      <div class="itinerary-summary">
        <div class="summary-box"><span>Duration</span><strong>${state.days} day${state.days > 1 ? 's' : ''}</strong></div>
        <div class="summary-box"><span>Distance</span><strong>${num(data.distanceKm).toLocaleString('en-IN')} km</strong></div>
        <div class="summary-box"><span>Recommended Transport</span><strong>${esc(selectedTransport)}</strong></div>
        <div class="summary-box"><span>Budget</span><strong>₹${Math.round(state.budget).toLocaleString('en-IN')}</strong></div>
      </div>

      <div class="itinerary-layout">
        <section class="days-column">
          <div class="section-heading">
            <div><h2>Day-wise Itinerary</h2><p>${state.days} days planned around ${esc(state.destination)}</p></div>
            <span class="live-badge"><i class="fas fa-wand-magic-sparkles"></i> Smart Plan</span>
          </div>

          ${itinerary.map(day => {
            const segments = makeSegments(day.activity);
            return `<article class="day-card">
              <div class="day-head">
                <div class="day-heading-left">
                  <div class="day-number">DAY ${esc(day.day)}</div>
                  <div class="day-title">${esc(day.title || dayTitle(Number(day.day), state.destination, data.international))}</div>
                </div>
                <div class="day-date"><i class="far fa-calendar"></i> ${esc(formatDate(day.date))}</div>
              </div>
              <div class="day-body">
                ${segments.map(segment => `<div class="activity-row">
                  <div class="activity-time">${esc(segment.period)}</div>
                  <div class="activity-icon"><i class="fas ${segment.icon}"></i></div>
                  <div class="activity-copy"><div class="activity-title">${esc(segment.title)}</div><div class="activity-desc">Planned for your ${esc(state.destination)} trip</div></div>
                </div>`).join('')}
              </div>
            </article>`;
          }).join('')}
        </section>

        <aside class="itinerary-sidebar">
          <div class="side-card">
            <h3><i class="fas fa-route"></i> Journey Flow</h3>
            <div class="journey-flow">
              <div><span>START</span><strong>${esc(state.from)}</strong></div>
              <i class="fas fa-arrow-right"></i>
              <div><span>DESTINATION</span><strong>${esc(state.destination)}</strong></div>
            </div>
            <p class="flow-note">${data.international ? 'International route: local transfer → departure airport → intercity flight/rail → arrival airport → local transfer → hotel.' : 'Domestic route: recommended intercity transport followed by local transfer to your hotel.'}</p>
          </div>

          <div class="side-card">
            <h3><i class="fas fa-plane-departure"></i> Smart Travel Decision</h3>
            <p>${esc(data.transport?.warning || 'Compare transport options before booking.')}</p>
            ${options.map(option => `<div class="transport-option ${option.recommended ? 'recommended' : ''}">
              <div><strong>${option.recommended ? '⭐ ' : ''}${esc(option.mode)}</strong><span>${num(option.estimatedTimeHours)} h</span></div>
              <small>Estimated ₹${Math.round(num(option.estimatedCost)).toLocaleString('en-IN')} · ${esc(option.reason || '')}</small>
            </div>`).join('') || '<div class="empty-box">Transport options are temporarily unavailable.</div>'}
          </div>

          <div class="side-card">
            <h3><i class="fas fa-location-dot"></i> Recommended Places</h3>
            ${attractions.length
              ? attractions.slice(0, 8).map(place => `<div class="place-chip"><i class="fas fa-location-dot"></i><span>${esc(typeof place === 'string' ? place : place.name)}</span></div>`).join('')
              : '<div class="empty-box">No live attractions returned. The itinerary is using destination-neutral planning rather than another city\'s data.</div>'}
          </div>

          <div class="side-card action-card">
            <button class="btn btn-primary" style="width:100%" onclick="location.href='planner.html'"><i class="fas fa-pen"></i> Change Trip</button>
          </div>
        </aside>
      </div>`;
  }

  async function load() {
    const state = {
      from: val('from'),
      destination: val('destination'),
      startDate: val('startDate'),
      endDate: val('endDate'),
      travelers: Math.max(1, parseInt(val('travelers', '1'), 10) || 1),
      budget: num(val('budget')),
      days: Math.max(1, parseInt(val('days', '0'), 10) || daysBetween(val('startDate'), val('endDate'))),
      transport: val('transport', 'any'),
      accommodation: val('accommodation', 'Standard Hotel')
    };

    if (!state.from || !state.destination) {
      document.getElementById('pageContent').innerHTML = `<div class="error-box"><strong>Trip details are missing.</strong><p>Go back to Planner and enter your starting point and destination.</p><a class="btn btn-primary" href="planner.html">Back to Planner</a></div>`;
      return;
    }

    try {
      const query = new URLSearchParams({
        from: state.from,
        destination: state.destination,
        travelers: String(state.travelers),
        transport: state.transport,
        date: state.startDate,
        days: String(state.days)
      });
      const response = await fetch(`${API_BASE}/api/smart-plan?${query.toString()}`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
      render(data, state);
    } catch (error) {
      console.error('[Dedicated Itinerary] smart-plan failed:', error);
      const international = /^(london|paris|dubai|singapore|new york|tokyo|sydney|toronto|berlin|rome|amsterdam|bangkok|bali|doha|maldives)$/i.test(state.destination) || (!/^(mumbai|goa|kerala|delhi|bangalore|bengaluru|jaipur|manali|ladakh|andaman|rishikesh|udaipur|pondicherry|munnar|darjeeling|hampi)$/i.test(state.from) && !/^(mumbai|goa|kerala|delhi|bangalore|bengaluru|jaipur|manali|ladakh|andaman|rishikesh|udaipur|pondicherry|munnar|darjeeling|hampi)$/i.test(state.destination));
      render({
        recommendationType: international ? 'International City Trip' : 'Smart Trip',
        distanceKm: 0,
        international,
        transport: { selected: state.transport === 'any' ? 'Compare' : state.transport, recommended: state.transport === 'any' ? 'Compare' : state.transport, options: [], warning: 'Live smart-plan data is temporarily unavailable. No destination-specific city data was invented.' },
        attractions: [],
        itinerary: genericFallback({ ...state, international })
      }, state);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    // The itinerary must not wait for profile/sidebar API calls to finish.
    // Start the page request immediately; initialize the shared layout in the background.
    try {
      if (window.App?.init) Promise.resolve(window.App.init()).catch(error => {
        console.warn('[Itinerary] Shared layout initialization failed:', error);
      });
    } catch (error) {
      console.warn('[Itinerary] Shared layout initialization failed:', error);
    }
    load();
  });
})();
