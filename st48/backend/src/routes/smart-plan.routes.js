import { Router } from 'express';

const router = Router();
const cache = new Map();

/* =========================================================
   SAFE HELPERS
========================================================= */

function safeNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function safePositiveNumber(value, fallback = 1) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function round1(value) {
  const n = safeNumber(value, 0);
  return Math.round(n * 10) / 10;
}

function cleanText(value, fallback = '') {
  const text = String(value ?? '').trim();
  return text || fallback;
}

/* =========================================================
   GEOCODING
========================================================= */

async function geocode(place) {
  const key = cleanText(place).toLowerCase();

  if (!key) return null;

  if (cache.has(key)) {
    return cache.get(key);
  }

  const url =
    `https://nominatim.openstreetmap.org/search` +
    `?q=${encodeURIComponent(place)}` +
    `&format=json` +
    `&addressdetails=1` +
    `&limit=1`;

  const response = await fetch(url, {
    headers: {
      'User-Agent':
        'SmartTravelPlanner-CollegeProject/1.0'
    }
  });

  if (!response.ok) {
    throw new Error(`Geocoding HTTP ${response.status}`);
  }

  const data = await response.json();

  if (!Array.isArray(data) || data.length === 0) {
    return null;
  }

  const item = data[0];

  const result = {
    lat: safeNumber(item.lat, 0),
    lng: safeNumber(item.lon, 0),
    country: cleanText(item.address?.country),
    displayName: cleanText(item.display_name, place)
  };

  if (
    !Number.isFinite(result.lat) ||
    !Number.isFinite(result.lng)
  ) {
    return null;
  }

  cache.set(key, result);

  return result;
}

/* =========================================================
   INTERNATIONAL CHECK
========================================================= */

function isInternational(from, destination) {
  const a = cleanText(from?.country).toLowerCase();
  const b = cleanText(destination?.country).toLowerCase();

  if (!a || !b) {
    return false;
  }

  return a !== b;
}

/* =========================================================
   HAVERSINE DISTANCE
========================================================= */

function calculateDistanceKm(a, b) {
  const lat1 = safeNumber(a?.lat);
  const lng1 = safeNumber(a?.lng);
  const lat2 = safeNumber(b?.lat);
  const lng2 = safeNumber(b?.lng);

  const earthRadius = 6371;

  const dLat =
    (lat2 - lat1) * Math.PI / 180;

  const dLng =
    (lng2 - lng1) * Math.PI / 180;

  const lat1Rad =
    lat1 * Math.PI / 180;

  const lat2Rad =
    lat2 * Math.PI / 180;

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1Rad) *
      Math.cos(lat2Rad) *
      Math.sin(dLng / 2) ** 2;

  const distance =
    earthRadius *
    2 *
    Math.atan2(
      Math.sqrt(h),
      Math.sqrt(1 - h)
    );

  return Number.isFinite(distance)
    ? distance
    : 0;
}

/* =========================================================
   TRANSPORT OPTIONS
========================================================= */

function transportOptions({
  international,
  distanceKm,
  travelers
}) {
  const distance = Math.max(
    0,
    safeNumber(distanceKm)
  );

  const t = Math.max(
    1,
    Math.round(
      safePositiveNumber(travelers, 1)
    )
  );

  const options = [];

  /* -------------------------------------------------------
     INTERNATIONAL
  ------------------------------------------------------- */

  if (international) {
    const flightTime = Math.max(
      1.5,
      round1(distance / 750)
    );

    const flightCost = Math.round(
      (7500 + distance * 11) * t
    );

    options.push({
      mode: 'Flight',
      recommended: true,
      reason:
        'International journey: flight is the practical primary intercity option.',
      estimatedTimeHours: flightTime,
      estimatedCost: flightCost
    });

    /*
      International train is only shown for shorter
      international routes.
    */
    if (distance <= 1200) {
      const trainTime = Math.max(
        2.5,
        round1(distance / 180)
      );

      const trainCost = Math.round(
        (4000 + distance * 7) * t
      );

      options.push({
        mode: 'Train',
        recommended: false,
        reason:
          'Consider international rail where a suitable service exists.',
        estimatedTimeHours: trainTime,
        estimatedCost: trainCost
      });
    }

    return options;
  }

  /* -------------------------------------------------------
     LONG DOMESTIC
  ------------------------------------------------------- */

  if (distance >= 900) {
    const flightTime = Math.max(
      1.5,
      round1(distance / 750)
    );

    const flightCost = Math.round(
      (5000 + distance * 8) * t
    );

    options.push({
      mode: 'Flight',
      recommended: true,
      reason:
        'Long-distance journey: flight saves substantial travel time.',
      estimatedTimeHours: flightTime,
      estimatedCost: flightCost
    });

    const trainTime = Math.max(
      5,
      round1(distance / 65)
    );

    const trainCost = Math.round(
      (1200 + distance * 2.5) * t
    );

    options.push({
      mode: 'Train',
      recommended: false,
      reason:
        'Lower-cost alternative if a suitable rail route exists.',
      estimatedTimeHours: trainTime,
      estimatedCost: trainCost
    });

    return options;
  }

  /* -------------------------------------------------------
     SHORT / MEDIUM DOMESTIC
  ------------------------------------------------------- */

  const carTime = Math.max(
    1,
    round1(distance / 65)
  );

  const carCost = Math.round(
    (distance / 15) * 105 +
    distance * 0.25
  );

  options.push({
    mode: 'Car',
    recommended: true,
    reason:
      'Good for shorter domestic trips and flexible local travel.',
    estimatedTimeHours: carTime,
    estimatedCost: carCost
  });

  const trainTime = Math.max(
    2,
    round1(distance / 70)
  );

  const trainCost = Math.round(
    (20 + distance * 0.035) * t
  );

  options.push({
    mode: 'Train',
    recommended: false,
    reason:
      'Compare rail for lower cost and less driving.',
    estimatedTimeHours: trainTime,
    estimatedCost: trainCost
  });

  const busTime = Math.max(
    2.5,
    round1(distance / 55)
  );

  const busCost = Math.round(
    (15 + distance * 0.025) * t
  );

  options.push({
    mode: 'Bus',
    recommended: false,
    reason:
      'Useful budget alternative on supported routes.',
    estimatedTimeHours: busTime,
    estimatedCost: busCost
  });

  return options;
}

/* =========================================================
   LIVE ATTRACTIONS
========================================================= */

async function getAttractions(destination, coords) {
  const lat = safeNumber(coords?.lat);
  const lng = safeNumber(coords?.lng);

  if (!lat || !lng) {
    return [];
  }

  const query = `
    [out:json][timeout:8];

    (
      node[
        "tourism"~"attraction|museum|viewpoint|gallery|zoo|theme_park"
      ](around:12000,${lat},${lng});

      way[
        "tourism"~"attraction|museum|viewpoint|gallery|zoo|theme_park"
      ](around:12000,${lat},${lng});
    );

    out center tags;
  `;

  try {
    const response = await fetch(
      'https://overpass-api.de/api/interpreter',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain',
          'User-Agent':
            'SmartTravelPlanner-CollegeProject/1.0'
        },
        body: query,
        signal: AbortSignal.timeout(9000)
      }
    );

    if (!response.ok) {
      return [];
    }

    const json = await response.json();

    const seen = new Set();

    const attractions = Array.isArray(json?.elements)
      ? json.elements
          .map(element => {
            const name =
              cleanText(element?.tags?.name);

            const type =
              cleanText(
                element?.tags?.tourism,
                'attraction'
              );

            return {
              name,
              type
            };
          })
          .filter(item => {
            if (!item.name) return false;

            const normalized =
              item.name.toLowerCase();

            if (seen.has(normalized)) {
              return false;
            }

            seen.add(normalized);

            return true;
          })
          .slice(0, 10)
      : [];

    return attractions;
  } catch (error) {
    console.warn(
      '[SmartPlan] Attraction lookup failed:',
      error.message
    );

    return [];
  }
}

/* =========================================================
   DATE HELPER
========================================================= */

function addDays(date, numberOfDays) {
  const base = new Date(`${date}T00:00:00`);

  if (Number.isNaN(base.getTime())) {
    const fallback = new Date();
    fallback.setDate(fallback.getDate() + numberOfDays);

    const year = fallback.getFullYear();
    const month = String(fallback.getMonth() + 1).padStart(2, '0');
    const day = String(fallback.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  base.setDate(base.getDate() + numberOfDays);

  const year = base.getFullYear();
  const month = String(base.getMonth() + 1).padStart(2, '0');
  const day = String(base.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

/* =========================================================
   DESTINATION FALLBACK
========================================================= */

/*
  IMPORTANT:
  These are NOT the primary source.

  Live OpenStreetMap attractions are always preferred.

  These are only used when OpenStreetMap returns
  zero attractions.
*/

function getDestinationFallback(destination) {
  const name =
    cleanText(destination, 'Trip');

  const key =
    name.toLowerCase();

  const known = {
    paris: [
      'Eiffel Tower',
      'Louvre Museum',
      'Seine River',
      'Notre-Dame area',
      'Arc de Triomphe',
      'Montmartre'
    ],

    london: [
      'Tower of London',
      'Westminster',
      'London Eye',
      'Buckingham Palace',
      'British Museum',
      'Covent Garden'
    ],

    mumbai: [
      'Gateway of India',
      'Marine Drive',
      'Colaba Causeway',
      'Chhatrapati Shivaji Maharaj Terminus',
      'Bandra Bandstand'
    ],

    goa: [
      'Baga Beach',
      'Calangute Beach',
      'Fort Aguada',
      'Panaji',
      'Dudhsagar Falls'
    ],

    kerala: [
      'Fort Kochi',
      'Alleppey Backwaters',
      'Munnar Tea Estates',
      'Mattancherry',
      'Kovalam'
    ],

    delhi: [
      'India Gate',
      'Red Fort',
      'Qutub Minar',
      'Humayun’s Tomb',
      'Connaught Place'
    ]
  };

  const matchedKey =
    Object.keys(known).find(
      item =>
        key === item ||
        key.startsWith(`${item},`) ||
        key.includes(item)
    );

  if (matchedKey) {
    return known[matchedKey];
  }

  /*
    Generic destination-specific fallback.
    It NEVER contains Goa-specific places.
  */
  return [
    `${name} city centre`,
    `Major attraction in ${name}`,
    `Local market in ${name}`,
    `Cultural area in ${name}`,
    `Scenic area around ${name}`
  ];
}

/* =========================================================
   BUILD ITINERARY
========================================================= */

function buildItinerary({
  destination,
  from,
  days,
  international,
  startDate,
  transport,
  attractions
}) {
  const destinationName =
    cleanText(destination, 'Trip');

  const fromName =
    cleanText(from, 'Origin');

  const numberOfDays = Math.max(
    1,
    Math.floor(
      safePositiveNumber(days, 1)
    )
  );

  const livePlaces = Array.isArray(attractions)
    ? attractions
        .map(item =>
          typeof item === 'string'
            ? cleanText(item)
            : cleanText(item?.name)
        )
        .filter(Boolean)
    : [];

  /*
    Live attractions first.
    Fallback only if there are no live attractions.
  */
  const places =
    livePlaces.length > 0
      ? livePlaces
      : getDestinationFallback(
          destinationName
        );

  const pick = index => {
    if (!places.length) {
      return `Explore ${destinationName}`;
    }

    return places[
      Math.abs(index) % places.length
    ];
  };

  const result = [];

  for (
    let i = 0;
    i < numberOfDays;
    i++
  ) {
    const firstDay = i === 0;
    const lastDay =
      i === numberOfDays - 1;

    let activity = '';

    /* -----------------------------------------------------
       INTERNATIONAL ARRIVAL
    ----------------------------------------------------- */

    if (
      firstDay &&
      international
    ) {
      activity =
        `${fromName} hotel → ` +
        `local transfer → ` +
        `airport → ` +
        `${transport} to ${destinationName} → ` +
        `arrival transfer → ` +
        `${destinationName} hotel check-in → ` +
        `evening near ${destinationName} city centre`;
    }

    /* -----------------------------------------------------
       DOMESTIC ARRIVAL
    ----------------------------------------------------- */

    else if (firstDay) {
      activity =
        `Arrival in ${destinationName} → ` +
        `local transfer → ` +
        `hotel check-in → ` +
        `${pick(0)}`;
    }

    /* -----------------------------------------------------
       INTERNATIONAL DEPARTURE
    ----------------------------------------------------- */

    else if (
      lastDay &&
      international
    ) {
      activity =
        `${pick(i)} → ` +
        `hotel checkout → ` +
        `local transfer → ` +
        `${destinationName} airport/station → ` +
        `return journey`;
    }

    /* -----------------------------------------------------
       DOMESTIC DEPARTURE
    ----------------------------------------------------- */

    else if (lastDay) {
      activity =
        `${pick(i)} → ` +
        `local shopping / relaxed sightseeing → ` +
        `hotel checkout → ` +
        `departure preparation`;
    }

    /* -----------------------------------------------------
       NORMAL DAY
    ----------------------------------------------------- */

    else {
      const firstPlace =
        pick(i * 2 - 1);

      const secondPlace =
        pick(i * 2);

      activity =
        `${firstPlace} → ` +
        `${secondPlace} → ` +
        `local food experience → ` +
        `relaxed evening`;
    }

    result.push({
      day: i + 1,
      date: addDays(
        startDate,
        i
      ),
      activity
    });
  }

  return result;
}

/* =========================================================
   MAIN SMART PLAN ROUTE
========================================================= */

router.get('/', async (req, res) => {
  try {
    const {
      from,
      destination,
      travelers = 1,
      transport = 'any',
      date
    } = req.query;

    /* -----------------------------------------------------
       VALIDATION
    ----------------------------------------------------- */

    const fromName =
      cleanText(from);

    const destinationName =
      cleanText(destination);

    if (
      !fromName ||
      !destinationName
    ) {
      return res.status(400).json({
        ok: false,
        error:
          'from and destination are required'
      });
    }

    /* -----------------------------------------------------
       DAYS
    ----------------------------------------------------- */

    const days = Math.max(
      1,
      Math.floor(
        safePositiveNumber(
          req.query.days,
          1
        )
      )
    );

    /* -----------------------------------------------------
       TRAVELERS
    ----------------------------------------------------- */

    const travelerCount =
      Math.max(
        1,
        Math.floor(
          safePositiveNumber(
            travelers,
            1
          )
        )
      );

    /* -----------------------------------------------------
       GEOCODE BOTH LOCATIONS
    ----------------------------------------------------- */

    const [
      origin,
      destinationCoords
    ] = await Promise.all([
      geocode(fromName),
      geocode(destinationName)
    ]);

    if (!origin) {
      return res.status(400).json({
        ok: false,
        error:
          `Unable to locate ${fromName}`
      });
    }

    if (!destinationCoords) {
      return res.status(400).json({
        ok: false,
        error:
          `Unable to locate ${destinationName}`
      });
    }

    /* -----------------------------------------------------
       DISTANCE
    ----------------------------------------------------- */

    const distanceKm =
      calculateDistanceKm(
        origin,
        destinationCoords
      );

    const safeDistance =
      round1(distanceKm);

    /* -----------------------------------------------------
       INTERNATIONAL
    ----------------------------------------------------- */

    const international =
      isInternational(
        origin,
        destinationCoords
      );

    /* -----------------------------------------------------
       TRANSPORT OPTIONS
    ----------------------------------------------------- */

    const options =
      transportOptions({
        international,
        distanceKm:
          safeDistance,
        travelers:
          travelerCount
      });

    const recommended =
      options.find(
        item =>
          item &&
          item.recommended === true
      ) ||
      options[0] ||
      null;

    let selected =
      recommended;

    /*
      If user specifically selected a transport,
      use it only if that option actually exists.
    */

    const requestedTransport =
      cleanText(
        transport,
        'any'
      ).toLowerCase();

    if (
      requestedTransport &&
      requestedTransport !== 'any'
    ) {
      const requested =
        options.find(
          item =>
            cleanText(
              item?.mode
            ).toLowerCase() ===
            requestedTransport
        );

      if (requested) {
        selected = requested;
      }
    }

    /* -----------------------------------------------------
       START DATE
    ----------------------------------------------------- */

    const startDate =
      /^\d{4}-\d{2}-\d{2}$/.test(
        String(date || '')
      )
        ? String(date)
        : new Date()
            .toISOString()
            .slice(0, 10);

    /* -----------------------------------------------------
       LIVE ATTRACTIONS
    ----------------------------------------------------- */

    const attractions =
      await getAttractions(
        destinationName,
        destinationCoords
      );

    /* -----------------------------------------------------
       SELECTED TRANSPORT
    ----------------------------------------------------- */

    const selectedMode =
      cleanText(
        selected?.mode,
        recommended?.mode ||
          (international
            ? 'Flight'
            : 'Car')
      );

    /* -----------------------------------------------------
       ITINERARY
    ----------------------------------------------------- */

    const itinerary =
      buildItinerary({
        destination:
          destinationName,

        from:
          fromName,

        days,

        international,

        startDate,

        transport:
          selectedMode,

        attractions
      });

    /* -----------------------------------------------------
       WARNING
    ----------------------------------------------------- */

    let warning = null;

    if (international) {
      warning =
        '✈️ International journey: book a flight or suitable international rail service. Car is not the default intercity option.';
    } else if (
      safeDistance >= 900
    ) {
      warning =
        '⚠️ Long journey: compare flight/train before choosing a car.';
    }

    /* -----------------------------------------------------
       SAFE TRANSPORT RESPONSE
    ----------------------------------------------------- */

    const safeOptions =
      options.map(option => ({
        mode:
          cleanText(
            option?.mode,
            'Transport'
          ),

        recommended:
          Boolean(
            option?.recommended
          ),

        reason:
          cleanText(
            option?.reason,
            'Travel option'
          ),

        estimatedTimeHours:
          round1(
            option?.estimatedTimeHours
          ),

        estimatedCost:
          Math.round(
            safeNumber(
              option?.estimatedCost,
              0
            )
          )
      }));

    /* -----------------------------------------------------
       FINAL RESPONSE
    ----------------------------------------------------- */

    return res.json({
      ok: true,

      from:
        fromName,

      destination:
        destinationName,

      date:
        date || null,

      startDate,

      days,

      travelers:
        travelerCount,

      fromCountry:
        cleanText(
          origin.country
        ),

      toCountry:
        cleanText(
          destinationCoords.country
        ),

      international,

      distanceKm:
        safeDistance,

      attractions,

     transport: {
  recommended:
    cleanText(
      recommended?.mode,
      international
        ? 'Flight'
        : 'Car'
    ),

  selected:
    selectedMode,

  warning,

  // Cost of the transport option actually selected
  estimatedCost:
    Math.round(
      safeNumber(
        selected?.estimatedCost,
        0
      )
    ),

  options:
    safeOptions
},

// Total estimated trip cost
estimatedCost:
  Math.round(
    safeNumber(
      selected?.estimatedCost,
      0
    )
  ),

      itinerary,

      recommendationType:
        international
          ? 'International City Trip'
          : safeDistance >= 900
            ? 'Long-Distance Trip'
            : 'Domestic Trip'
    });

  } catch (error) {
    console.error(
      '[SmartPlan]',
      error
    );

    return res.status(502).json({
      ok: false,
      error:
        'Unable to analyse this route',
      message:
        cleanText(
          error?.message,
          'Unknown smart-plan error'
        )
    });
  }
});

/* =========================================================
   EXPORT
========================================================= */

export default router;