import { Router } from 'express';

const router = Router();

const CITY_COORDS = {
  mumbai: { lat: 19.0760, lng: 72.8777 },
  delhi: { lat: 28.6139, lng: 77.2090 },
  bangalore: { lat: 12.9716, lng: 77.5946 },
  goa: { lat: 15.2993, lng: 74.1240 },
  manali: { lat: 32.2432, lng: 77.1892 },
  kerala: { lat: 9.9312, lng: 76.2673 },
  jaipur: { lat: 26.9124, lng: 75.7873 },
  andaman: { lat: 11.7401, lng: 92.6586 },
  ladakh: { lat: 34.1526, lng: 77.5770 },
  rishikesh: { lat: 30.0869, lng: 78.2676 },
  udaipur: { lat: 24.5854, lng: 73.7125 },
  pondicherry: { lat: 11.9416, lng: 79.8083 },
  munnar: { lat: 10.0889, lng: 77.0595 },
  darjeeling: { lat: 27.0360, lng: 88.2627 },
  hampi: { lat: 15.3350, lng: 76.4600 },

  "baga beach": {
    lat: 15.5553,
    lng: 73.7517
  },

  "fort aguada": {
    lat: 15.4924,
    lng: 73.7738
  },

  "calangute beach": {
    lat: 15.5439,
    lng: 73.7553
  },

  panaji: {
    lat: 15.4909,
    lng: 73.8278
  }
};


// ==========================================
// Geocoding Cache
// ==========================================

const GEOCODE_CACHE = new Map();


// ==========================================
// Lookup Known City
// ==========================================

function lookupCity(name) {

  const key =
    String(name || '')
      .trim()
      .toLowerCase();

  return CITY_COORDS[key] || null;
}


// ==========================================
// Dynamic Geocoding
// OpenStreetMap Nominatim
// ==========================================

async function geocodePlace(name) {

  const key =
    String(name || '')
      .trim()
      .toLowerCase();

  if (!key) {
    return null;
  }

  // Check existing hardcoded locations first
  const known =
    lookupCity(key);

  if (known) {
    const country = ['mumbai','delhi','bangalore','goa','manali','kerala','jaipur','andaman','ladakh','rishikesh','udaipur','pondicherry','munnar','darjeeling','hampi'].includes(key) ? 'India' : '';
    return { lat: known.lat, lng: known.lng, name, country };
  }

  // Check cache
  if (GEOCODE_CACHE.has(key)) {
    return GEOCODE_CACHE.get(key);
  }

  const url =
    `https://nominatim.openstreetmap.org/search` +
    `?q=${encodeURIComponent(name)}` +
    `&format=jsonv2` +
    `&addressdetails=1` +
    `&limit=1`;

  const response =
    await fetch(url, {
      headers: {
        'User-Agent':
          'SmartTravel-College-Project/1.0'
      }
    });

  if (!response.ok) {
    throw new Error(
      `Geocoding service returned HTTP ${response.status}`
    );
  }

  const data =
    await response.json();

  if (!Array.isArray(data) || !data.length) {
    return null;
  }

  const result = data[0];

  const coords = {
    lat: Number(result.lat),
    lng: Number(result.lon),
    name: result.display_name || name,
    country: result.address?.country || ''
  };

  GEOCODE_CACHE.set(key, coords);

  return coords;
}


// ==========================================
// Resolve Location
// ==========================================

async function resolveLocation(name) {

  const coords =
    await geocodePlace(name);

  if (!coords) {
    throw new Error(
      `Location not found: ${name}`
    );
  }

  return coords;
}


// ==========================================
// OSRM Road Route
// ==========================================

async function getRoadRoute(from, to) {

  const url =
    `https://router.project-osrm.org/route/v1/driving/` +
    `${from.lng},${from.lat};${to.lng},${to.lat}` +
    `?overview=full&geometries=geojson`;

  const response =
    await fetch(url);

  if (!response.ok) {

    throw new Error(
      `Routing service returned HTTP ${response.status}`
    );
  }

  const data =
    await response.json();

  if (
    data.code !== 'Ok' ||
    !data.routes ||
    !data.routes.length
  ) {

    throw new Error(
      'No driving route found for these locations.'
    );
  }

  const route =
    data.routes[0];

  return {

    distanceKm:
      Number(route.distance / 1000),

    durationMinutes:
      Math.round(route.duration / 60),

    geometry:
      route.geometry

  };
}


// ==========================================
// GET /search — server-side place suggestions
// Uses the backend so browser CORS restrictions do not block Nominatim.
// ==========================================
router.get('/search', async (req, res) => {
  const query = String(req.query.q || '').trim();
  if (query.length < 3) return res.json({ results: [] });

  try {
    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('q', query);
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('addressdetails', '1');
    url.searchParams.set('limit', '5');

    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'SmartTravel-College-Project/1.0 (place search)'
      },
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) {
      return res.status(502).json({ error: `Place search service returned HTTP ${response.status}`, results: [] });
    }
    const data = await response.json();
    const results = (Array.isArray(data) ? data : []).map((item) => ({
      displayName: item.display_name || query,
      lat: Number(item.lat),
      lng: Number(item.lon),
      country: item.address?.country || ''
    })).filter((item) => Number.isFinite(item.lat) && Number.isFinite(item.lng));
    return res.json({ results });
  } catch (error) {
    console.error('[Routes] Place search failed:', error.message);
    return res.status(502).json({ error: 'Place search is temporarily unavailable.', results: [] });
  }
});

// ==========================================
// GET /geocode — resolve a typed place to coordinates
// ==========================================
router.get('/geocode', async (req, res) => {
  const query = String(req.query.q || '').trim();
  if (!query) return res.status(400).json({ error: 'q is required' });
  try {
    const place = await geocodePlace(query);
    if (!place) return res.status(404).json({ error: `Location not found: ${query}` });
    return res.json({
      lat: Number(place.lat),
      lng: Number(place.lng),
      country: place.country || '',
      displayName: place.name || query
    });
  } catch (error) {
    console.error('[Routes] Geocode failed:', error.message);
    return res.status(502).json({ error: error.message || 'Unable to search for this location.' });
  }
});

// ==========================================
// GET /distance
// ==========================================

router.get('/distance', async (req, res) => {

  try {

    const {
      from,
      to
    } = req.query;


    // -------------------------------
    // Validate
    // -------------------------------

    if (!from || !to) {

      return res.status(400).json({

        error:
          'from and to required'

      });
    }


    // -------------------------------
    // Same location
    // -------------------------------

    if (
      String(from).trim().toLowerCase() ===
      String(to).trim().toLowerCase()
    ) {

      return res.status(400).json({

        error:
          'From and destination cannot be the same'

      });
    }


    // -------------------------------
    // Resolve locations
    // -------------------------------

    const a =
      await resolveLocation(from);

    const b =
      await resolveLocation(to);


    // -------------------------------
    // Real Road Route
    // -------------------------------

    const route =
      await getRoadRoute(a, b);


    // -------------------------------
    // Response
    // -------------------------------

    res.json({

      from,

      to,

      fromCoordinates: {
        lat: a.lat,
        lng: a.lng
      },

      toCoordinates: {
        lat: b.lat,
        lng: b.lng
      },

      fromCountry: a.country || '',
      toCountry: b.country || '',

      distanceKm:
        Number(
          route.distanceKm.toFixed(2)
        ),

      durationMinutes:
        route.durationMinutes,

      method:
        'osrm-road-routing',

      geometry:
        route.geometry

    });

  } catch (error) {

    console.error(
      '[Routes] Distance error:',
      error.message
    );

    res.status(500).json({

      error:
        'Unable to calculate road route.',

      message:
        error.message

    });
  }
});


// ==========================================
// POST /optimize
// ==========================================

router.post('/optimize', async (req, res) => {

  try {

    const {
      places = []
    } = req.body || {};


    if (
      !Array.isArray(places) ||
      places.length < 2
    ) {

      return res.status(400).json({

        error:
          'At least 2 places required'

      });
    }


    const resolved = [];


    // -------------------------------
    // Resolve all places
    // -------------------------------

    for (const name of places) {

      const coords =
        await resolveLocation(name);

      resolved.push({

        name,

        lat:
          coords.lat,

        lng:
          coords.lng

      });
    }


    // -------------------------------
    // Calculate every road segment
    // -------------------------------

    let totalDistanceKm = 0;

    let totalDurationMinutes = 0;

    const routeCoordinates = [];


    for (
      let i = 0;
      i < resolved.length - 1;
      i++
    ) {

      const from =
        resolved[i];

      const to =
        resolved[i + 1];


      const route =
        await getRoadRoute(from, to);


      totalDistanceKm +=
        route.distanceKm;


      totalDurationMinutes +=
        route.durationMinutes;


      if (
        route.geometry &&
        route.geometry.coordinates
      ) {

        routeCoordinates.push(
          ...route.geometry.coordinates
        );

      }

    }


    // -------------------------------
    // Fuel Estimate
    // -------------------------------

    totalDistanceKm =
      Number(
        totalDistanceKm.toFixed(2)
      );


    const mileageKmL = 15;

    const fuelPricePerLitre = 105;


    const estimatedFuelLitres =
      Number(
        (
          totalDistanceKm /
          mileageKmL
        ).toFixed(1)
      );


    const estimatedFuelCost =
      Math.round(
        estimatedFuelLitres *
        fuelPricePerLitre
      );


    // -------------------------------
    // Response
    // -------------------------------

    res.json({

      places:
        resolved,

      totalDistanceKm,

      estimatedTimeMinutes:
        totalDurationMinutes,

      estimatedFuelLitres,

      estimatedFuelCost,

      geometry: {

        type:
          'LineString',

        coordinates:
          routeCoordinates

      },

      method:
        'osrm-road-routing'

    });

  } catch (error) {

    console.error(
      '[Routes] Optimize error:',
      error.message
    );

    res.status(500).json({

      error:
        'Unable to optimize route.',

      message:
        error.message

    });

  }

});


export default router;