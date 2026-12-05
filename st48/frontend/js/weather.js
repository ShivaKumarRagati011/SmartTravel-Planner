// ============================================
// Weather helper — uses backend /api/weather
// ============================================
const Weather = {
  _cache: {},
  _cacheMs: 10 * 60 * 1000,   // 10 min

  async current(city) {
    const key = String(city || '').toLowerCase().trim();
    if (!key) return null;

    const hit = this._cache[key];
    if (hit && Date.now() - hit._at < this._cacheMs) return hit.data;

    try {
      const r = await fetch(
        `${location.protocol}//${location.hostname}:5000/api/weather/` + encodeURIComponent(city)
      );
      const data = await r.json();
      this._cache[key] = { data, _at: Date.now() };
      return data;
    } catch (e) {
      console.warn('Weather fetch failed:', e);
      return null;
    }
  },

  async forecast(city, days = 5) {
    try {
      const r = await fetch(
        `${location.protocol}//${location.hostname}:5000/api/weather/${encodeURIComponent(city)}/forecast?days=${days}`
      );
      return await r.json();
    } catch (e) {
      return null;
    }
  },

  widgetHTML(w, opts = {}) {
    if (!w || w.error) {
      return `<div style="padding:20px;text-align:center;color:var(--text-muted);font-size:0.85rem;">
        <i class="fas fa-cloud-slash" style="font-size:1.4rem;opacity:0.5;display:block;margin-bottom:6px;"></i>
        Weather unavailable
      </div>`;
    }

    const temp     = Math.round(w.temp);
    const feels    = Math.round(w.feelsLike);
    const icon     = w.icon || 'fa-cloud-sun';
    const label    = w.condition || '';

    return `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;">
        <div>
          <div style="font-size:0.78rem;opacity:0.85;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;">Live Weather</div>
          <div style="font-size:1.25rem;font-weight:800;margin-top:4px;">${w.city}</div>
          <div style="font-size:0.8rem;opacity:0.85;margin-top:2px;">${label}</div>
        </div>
        <i class="fas ${icon}" style="font-size:2.6rem;opacity:0.95;"></i>
      </div>
      <div style="display:flex;align-items:flex-end;gap:12px;margin-top:20px;">
        <div style="font-size:3rem;font-weight:800;line-height:1;">${temp}°</div>
        <div style="font-size:0.8rem;opacity:0.9;padding-bottom:8px;">
          <div>Feels like ${feels}°</div>
          <div>Humidity ${w.humidity}%</div>
          <div>Wind ${Math.round(w.windKph)} kph</div>
        </div>
      </div>
    `;
  },

  forecastStripHTML(fc) {
    if (!fc || !fc.forecast || !fc.forecast.length) return '';
    return fc.forecast.map(d => {
      const day = new Date(d.date).toLocaleDateString('en-IN', { weekday: 'short' });
      return `
        <div style="text-align:center;font-size:0.72rem;opacity:0.9;min-width:56px;">
          <div style="font-weight:700;">${day}</div>
          <i class="fas ${d.icon || 'fa-sun'}" style="margin:6px 0;display:block;"></i>
          <div>${Math.round(d.max)}° / ${Math.round(d.min)}°</div>
          <div style="opacity:0.7;font-size:0.66rem;margin-top:2px;">💧${d.rainChance}%</div>
        </div>
      `;
    }).join('');
  }
};


window.Weather = Weather;