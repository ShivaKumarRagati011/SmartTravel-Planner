const COORDS = {
  mumbai:      { lat: 19.0760, lng: 72.8777 },
  delhi:       { lat: 28.6139, lng: 77.2090 },
  bangalore:   { lat: 12.9716, lng: 77.5946 },
  goa:         { lat: 15.2993, lng: 74.1240 },
  manali:      { lat: 32.2432, lng: 77.1892 },
  kerala:      { lat:  9.9312, lng: 76.2673 },
  jaipur:      { lat: 26.9124, lng: 75.7873 },
  andaman:     { lat: 11.7401, lng: 92.6586 },
  ladakh:      { lat: 34.1526, lng: 77.5770 },
  rishikesh:   { lat: 30.0869, lng: 78.2676 },
  udaipur:     { lat: 24.5854, lng: 73.7125 },
  pondicherry: { lat: 11.9416, lng: 79.8083 },
  munnar:      { lat: 10.0889, lng: 77.0595 },
  darjeeling:  { lat: 27.0360, lng: 88.2627 },
  hampi:       { lat: 15.3350, lng: 76.4600 }
};

const GEOCODE_CACHE = new Map();

async function resolveCoordinates(city) {
  const key = String(city || '').trim().toLowerCase();
  const known = COORDS[key];
  if (known) return known;
  if (GEOCODE_CACHE.has(key)) return GEOCODE_CACHE.get(key);
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(city)}&format=json&limit=1`;
  const response = await fetch(url, { headers: { 'User-Agent': 'SmartTravelPlanner/1.0' } });
  if (!response.ok) throw new Error(`Geocoding HTTP ${response.status}`);
  const data = await response.json();
  if (!data.length) return null;
  const coords = { lat: Number(data[0].lat), lng: Number(data[0].lon) };
  GEOCODE_CACHE.set(key, coords);
  return coords;
}

const WMO = {
  0:  { text: 'Clear sky',           icon: 'fa-sun' },
  1:  { text: 'Mainly clear',        icon: 'fa-sun' },
  2:  { text: 'Partly cloudy',       icon: 'fa-cloud-sun' },
  3:  { text: 'Overcast',            icon: 'fa-cloud' },
  45: { text: 'Fog',                 icon: 'fa-smog' },
  48: { text: 'Rime fog',            icon: 'fa-smog' },
  51: { text: 'Light drizzle',       icon: 'fa-cloud-rain' },
  53: { text: 'Drizzle',             icon: 'fa-cloud-rain' },
  55: { text: 'Heavy drizzle',       icon: 'fa-cloud-rain' },
  61: { text: 'Light rain',          icon: 'fa-cloud-rain' },
  63: { text: 'Rain',                icon: 'fa-cloud-rain' },
  65: { text: 'Heavy rain',          icon: 'fa-cloud-showers-heavy' },
  71: { text: 'Light snow',          icon: 'fa-snowflake' },
  73: { text: 'Snow',                icon: 'fa-snowflake' },
  75: { text: 'Heavy snow',          icon: 'fa-snowflake' },
  77: { text: 'Snow grains',         icon: 'fa-snowflake' },
  80: { text: 'Rain showers',        icon: 'fa-cloud-rain' },
  81: { text: 'Rain showers',        icon: 'fa-cloud-rain' },
  82: { text: 'Violent showers',     icon: 'fa-cloud-showers-heavy' },
  85: { text: 'Snow showers',        icon: 'fa-snowflake' },
  86: { text: 'Snow showers',        icon: 'fa-snowflake' },
  95: { text: 'Thunderstorm',        icon: 'fa-bolt' },
  96: { text: 'Thunderstorm + hail', icon: 'fa-cloud-bolt' },
  99: { text: 'Thunderstorm + hail', icon: 'fa-cloud-bolt' }
};

async function fetchJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

export async function getCurrentWeather(city) {
  const co = await resolveCoordinates(city);
  if (!co) return { city, error: 'Unknown city: ' + city };

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${co.lat}&longitude=${co.lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m`;
  const j   = await fetchJSON(url);
  const c   = j.current || {};
  const wmo = WMO[c.weather_code] || WMO[0];

  return {
    city,
    temp:       c.temperature_2m,
    feelsLike:  c.apparent_temperature,
    humidity:   c.relative_humidity_2m,
    windKph:    c.wind_speed_10m,
    code:       c.weather_code,
    condition:  wmo.text,
    icon:       wmo.icon,
    source:     'open-meteo',
    updated:    new Date().toISOString()
  };
}

export async function getWeatherForecast(city, days = 5) {
  const co = await resolveCoordinates(city);
  if (!co) return { city, forecast: [] };

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${co.lat}&longitude=${co.lng}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=${days}`;
  const j   = await fetchJSON(url);
  const d   = j.daily || {};

  const forecast = (d.time || []).map((date, i) => {
    const wmo = WMO[d.weather_code?.[i]] || WMO[0];
    return {
      date,
      code:       d.weather_code?.[i],
      condition:  wmo.text,
      icon:       wmo.icon,
      max:        d.temperature_2m_max?.[i],
      min:        d.temperature_2m_min?.[i],
      rainChance: d.precipitation_probability_max?.[i] ?? 0
    };
  });

  const rainyDays = forecast.filter(f => (f.rainChance || 0) >= 50).length;

  return { city, days, forecast, rainyDays, source: 'open-meteo' };
}