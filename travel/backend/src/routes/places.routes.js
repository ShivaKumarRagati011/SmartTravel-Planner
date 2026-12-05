import { Router } from 'express';

const router = Router();

/* =========================================================
   CACHE
========================================================= */

const geoCache = new Map();
const placesCache = new Map();

const CACHE_TIME = 10 * 60 * 1000;


/* =========================================================
   SAFE HELPERS
========================================================= */

function cleanText(value, fallback = '') {
  const text = String(value ?? '').trim();
  return text || fallback;
}

function safeNumber(value, fallback = 0) {
  const number = Number(value);

  return Number.isFinite(number)
    ? number
    : fallback;
}


/* =========================================================
   GENERIC / INVALID NAMES
========================================================= */

const GENERIC_NAMES = new Set([
  'restaurant',
  'cafe',
  'café',
  'food',
  'food and dining',
  'food & dining',
  'hotel',
  'hostel',
  'shop',
  'shopping',
  'market',
  'attraction',
  'tourist attraction',
  'landmark',
  'museum',
  'hospital',
  'clinic',
  'atm',
  'bank',
  'store',
  'resort',
  'guest house',
  'guesthouse',
  'motel'
]);

function isGenericName(name) {
  const value = cleanText(name).toLowerCase();

  return GENERIC_NAMES.has(value);
}


/* =========================================================
   BAD PLACE TYPES
   These should never appear as tourist attractions
========================================================= */

const BAD_ATTRACTION_TYPES = new Set([
  'subway_entrance',
  'bus_stop',
  'bus_station',
  'tram_stop',
  'train_station',
  'station',
  'railway',
  'platform',
  'stop',
  'parking',
  'fuel',
  'bench',
  'toilets',
  'taxi',
  'parking_entrance',
  'bicycle_parking',
  'motorcycle_parking'
]);


/* =========================================================
   GEOCODING
   WORLDWIDE
========================================================= */

async function geocode(city) {
  const queries = [
    city,
    `${city}, India`,
    `${city}, Japan`,
    `${city}, France`,
    `${city}, United Kingdom`,
    `${city}, United Arab Emirates`
  ];

  for (const query of queries) {
    try {
      console.log(`[Places] Geocoding: ${query}`);

      const url =
        `https://nominatim.openstreetmap.org/search` +
        `?q=${encodeURIComponent(query)}` +
        `&format=json` +
        `&addressdetails=1` +
        `&limit=5`;

      const response = await fetch(url, {
        headers: {
          "User-Agent": "SmartTravelPlanner-CollegeProject/1.0"
        },
        signal: AbortSignal.timeout(10000)
      });

      console.log(
        `[Places] Nominatim HTTP ${response.status} for ${query}`
      );

      if (!response.ok) {
        continue;
      }

      const results = await response.json();

      console.log(
        `[Places] Nominatim results for ${query}: ${results.length}`
      );

      if (!Array.isArray(results) || results.length === 0) {
        continue;
      }

      const preferred = results.find((r) => {
        const type = String(r.type || "").toLowerCase();
        const category = String(r.category || "").toLowerCase();

        return (
          ["city", "town", "municipality", "village"].includes(type) ||
          category === "place"
        );
      });

      const result = preferred || results[0];

      const lat = Number(result.lat);
      const lon = Number(result.lon);

      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lon)
      ) {
        continue;
      }

      console.log(
        `[Places] Found ${city}: ${lat}, ${lon}`
      );

      return {
        lat,
        lon,
        displayName: result.display_name || city,
        address: result.address || {},
        type: result.type || "",
        category: result.category || ""
      };

    } catch (error) {
      console.error(
        `[Places] Geocoding failed for "${query}":`,
        error.message
      );
    }
  }

  console.error(`[Places] Could not geocode: ${city}`);

  return null;
}


/* =========================================================
   DISTANCE
========================================================= */

function distanceKm(
  lat1,
  lon1,
  lat2,
  lon2
) {

  if (
    !Number.isFinite(lat1) ||
    !Number.isFinite(lon1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lon2)
  ) {
    return null;
  }

  const earthRadius = 6371;

  const dLat =
    (lat2 - lat1) *
    Math.PI /
    180;

  const dLon =
    (lon2 - lon1) *
    Math.PI /
    180;

  const lat1Rad =
    lat1 *
    Math.PI /
    180;

  const lat2Rad =
    lat2 *
    Math.PI /
    180;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1Rad) *
      Math.cos(lat2Rad) *
      Math.sin(dLon / 2) ** 2;

  const c =
    2 *
    Math.atan2(
      Math.sqrt(a),
      Math.sqrt(1 - a)
    );

  return Number(
    (
      earthRadius *
      c
    ).toFixed(2)
  );
}


/* =========================================================
   CATEGORY RADIUS
========================================================= */

const CATEGORY_RADIUS = {
  restaurant: 15000,
  shopping: 15000,
  attraction: 15000,
  hotel: 15000,
  hospital: 15000,
  atm: 15000
};


/* =========================================================
   NOMINATIM FALLBACK MAX DISTANCE
========================================================= */

const FALLBACK_MAX_DISTANCE = {
  restaurant: 15,
  shopping: 15,
  attraction: 15,
  hotel: 15,
  hospital: 15,
  atm: 15
};


/* =========================================================
   OVERPASS CATEGORY FILTERS
========================================================= */

const CATEGORY_FILTERS = {

  restaurant: `
    nwr["amenity"="restaurant"]
      (around:RADIUS,LAT,LON);
  `,

  shopping: `
  (
    nwr["shop"="mall"]
      (around:RADIUS,LAT,LON);

    nwr["shop"="department_store"]
      (around:RADIUS,LAT,LON);

    nwr["shop"="supermarket"]
      (around:RADIUS,LAT,LON);

    nwr["shop"="variety_store"]
      (around:RADIUS,LAT,LON);

    nwr["shop"="market"]
      (around:RADIUS,LAT,LON);

    nwr["amenity"="marketplace"]
      (around:RADIUS,LAT,LON);
  );
`,

  attraction: `
    (
      nwr["tourism"~"attraction|museum|viewpoint|zoo|theme_park|gallery|aquarium"]
        (around:RADIUS,LAT,LON);

      nwr["historic"]
        (around:RADIUS,LAT,LON);
    );
  `,

  hotel: `
    nwr["tourism"~"hotel|hostel|guest_house|motel|resort"]
      (around:RADIUS,LAT,LON);
  `,

  hospital: `
    (
      nwr["amenity"="hospital"]
        (around:RADIUS,LAT,LON);

      nwr["amenity"="clinic"]
        (around:RADIUS,LAT,LON);
    );
  `,

  atm: `
    nwr["amenity"="atm"]
      (around:RADIUS,LAT,LON);
  `

};


/* =========================================================
   QUALITY SCORE
========================================================= */

function qualityScore(
  element,
  category
) {

  const tags =
    element?.tags || {};

  let score = 0;


  /* Named place */

  if (tags.name) {
    score += 50;
  }


  /* Description / cuisine */

  if (
    tags.description ||
    tags.cuisine
  ) {
    score += 10;
  }


  /* Address */

  if (
    tags['addr:street'] ||
    tags['addr:city']
  ) {
    score += 5;
  }


  /* Website */

  if (
    tags.website ||
    tags['contact:website']
  ) {
    score += 10;
  }


  /* Phone */

  if (
    tags.phone ||
    tags['contact:phone']
  ) {
    score += 5;
  }


  /* Opening hours */

  if (tags.opening_hours) {
    score += 5;
  }


  /* Restaurant */

  if (
    category === 'restaurant' &&
    tags.cuisine
  ) {
    score += 15;
  }


  /* Hotel */

  if (category === 'hotel') {

    const stars =
      Number(tags.stars) || 0;

    score += Math.min(
      stars * 5,
      25
    );
  }


  /* Attraction */

  if (category === 'attraction') {

    if (tags.wikipedia) {
      score += 15;
    }

    if (tags.wikidata) {
      score += 10;
    }

    if (
      tags.tourism === 'attraction' ||
      tags.tourism === 'museum' ||
      tags.tourism === 'viewpoint'
    ) {
      score += 10;
    }

    if (tags.historic) {
      score += 8;
    }
  }


  /* Shopping */

  if (category === 'shopping') {

    const importantShops = [

      'mall',

      'department_store',

      'supermarket',

      'market',

      'clothes',

      'shoes',

      'electronics',

      'gift',

      'jewelry',

      'books'

    ];

    if (
      importantShops.includes(
        String(
          tags.shop || ''
        ).toLowerCase()
      )
    ) {

      score += 15;
    }
  }

  return score;
}


/* =========================================================
   NORMALIZE OVERPASS PLACE
========================================================= */

function normalizePlace(
  element,
  category,
  center
) {

  const tags =
    element?.tags || {};

  const latitude =
    element?.lat ??
    element?.center?.lat ??
    null;

  const longitude =
    element?.lon ??
    element?.center?.lon ??
    null;


  if (
    !Number.isFinite(
      Number(latitude)
    ) ||
    !Number.isFinite(
      Number(longitude)
    )
  ) {
    return null;
  }


  const distance =
    distanceKm(
      center.lat,
      center.lon,
      Number(latitude),
      Number(longitude)
    );


  if (
    distance === null ||
    distance > 5
  ) {
    return null;
  }


  const name =
    cleanText(
      tags.name
    );


  if (!name) {
    return null;
  }


  if (
    isGenericName(name)
  ) {
    return null;
  }


  /*
    Remove transport-related
    places from attraction results.
  */

  if (
    category === 'attraction' &&
    BAD_ATTRACTION_TYPES.has(
      String(
        tags.amenity ||
        tags.railway ||
        tags.public_transport ||
        tags.highway ||
        ''
      ).toLowerCase()
    )
  ) {
    return null;
  }


  let description =
    tags.description ||
    tags.cuisine ||
    tags.shop ||
    tags.tourism ||
    tags.historic ||
    '';


  if (!description) {

    const defaults = {

      restaurant:
        'Food & dining',

      shopping:
        'Shopping',

      attraction:
        'Tourist attraction',

      hotel:
        'Accommodation',

      hospital:
        'Healthcare',

      atm:
        'ATM'

    };

    description =
      defaults[category] ||
      'Nearby place';
  }


  let rating = null;


  /*
    Never invent ratings.
  */

  if (tags.stars) {

    const stars =
      Number(
        tags.stars
      );

    if (
      Number.isFinite(stars) &&
      stars > 0
    ) {

      rating =
        stars;
    }
  }


  const address = [

    tags['addr:housenumber'],

    tags['addr:street'],

    tags['addr:suburb'],

    tags['addr:city'],

    tags['addr:postcode']

  ]
    .filter(Boolean)
    .join(', ');


  return {

    id:
      `${element.type}-${element.id}`,

    name,

    type:
      category,

    latitude:
      Number(latitude),

    longitude:
      Number(longitude),

    dist:
      distance,

    rating,

    desc:
      cleanText(
        description,
        'Nearby place'
      ),

    address,

    phone:
      tags.phone ||
      tags['contact:phone'] ||
      '',

    website:
      tags.website ||
      tags['contact:website'] ||
      '',

    openingHours:
      tags.opening_hours ||
      '',

    cuisine:
      tags.cuisine ||
      '',

    shopType:
      tags.shop ||
      '',

    score:
      qualityScore(
        element,
        category
      )

  };
}


/* =========================================================
   OVERPASS LOOKUP
========================================================= */

async function fetchOverpass(
  query
) {

  const endpoints = [

    'https://overpass-api.de/api/interpreter',

    'https://overpass.kumi.systems/api/interpreter',

    'https://overpass.private.coffee/api/interpreter'

  ];


  for (
    const endpoint of endpoints
  ) {

    try {

      console.log(
        `[Places] Trying Overpass: ${endpoint}`
      );


      const response =
        await fetch(
          endpoint,
          {

            method:
              'POST',

            headers: {

              'Content-Type':
                'text/plain',

              'User-Agent':
                'SmartTravelPlanner-CollegeProject/1.0'

            },

            body:
              query,

            signal:
              AbortSignal.timeout(
                8000
              )

          }
        );


      if (!response.ok) {

        console.warn(
          `[Places] Overpass HTTP ${response.status}: ${endpoint}`
        );

        continue;
      }


      const data =
        await response.json();


      const elements =
        Array.isArray(
          data?.elements
        )
          ? data.elements
          : [];


      console.log(
        `[Places] Overpass returned ${elements.length} elements`
      );


      if (
        elements.length > 0
      ) {

        return elements;
      }

    } catch (error) {

      console.warn(
        `[Places] Overpass failed: ${endpoint}`,
        error.message
      );
    }
  }


  return [];
}


/* =========================================================
   NOMINATIM QUERIES
========================================================= */

function getNominatimQueries(
  city,
  category
) {

  const queries = {

    restaurant: [

      `restaurant ${city}`,

      `cafe ${city}`,

      `food ${city}`

    ],

    shopping: [
  `mall ${city}`,
  `shopping mall ${city}`,
  `shopping centre ${city}`,
  `shopping complex ${city}`,
  `department store ${city}`,
  `supermarket ${city}`,
  `market ${city}`,
  `shopping market ${city}`,
  `shopping ${city}`
],

    attraction: [

      `tourist attraction ${city}`,

      `tourist site ${city}`,

      `museum ${city}`,

      `monument ${city}`,

      `historic site ${city}`,

      `landmark ${city}`,

      `viewpoint ${city}`,

      `tourism ${city}`

    ],

    hotel: [

      `hotel ${city}`,

      `hostel ${city}`,

      `resort ${city}`

    ],

    hospital: [

      `hospital ${city}`,

      `clinic ${city}`

    ],

    atm: [

      `ATM ${city}`,

      `bank ATM ${city}`

    ]

  };

  return (
    queries[category] ||
    queries.restaurant
  );
}


/* =========================================================
   NOMINATIM SEARCH
========================================================= */

async function searchNominatimPlaces(
  city,
  category,
  center
) {

  const searchList =
    getNominatimQueries(
      city,
      category
    );


  const results = [];


  /*
    Destination-centered
    search box.

    This prevents results
    from completely different
    countries.
  */

  const box =
    0.15;


  const left =
    center.lon - box;

  const right =
    center.lon + box;

  const top =
    center.lat + box;

  const bottom =
    center.lat - box;


  const viewbox =
    `${left},${top},${right},${bottom}`;


  for (
    const search of searchList
  ) {

    try {

      console.log(
        `[Places] Nominatim search: ${search}`
      );


      const url =
        `https://nominatim.openstreetmap.org/search` +
        `?q=${encodeURIComponent(search)}` +
        `&format=json` +
        `&addressdetails=1` +
        `&limit=20` +
        `&viewbox=${encodeURIComponent(viewbox)}` +
        `&bounded=1`;


      const response =
        await fetch(
          url,
          {

            headers: {

              'User-Agent':
                'SmartTravelPlanner-CollegeProject/1.0'

            },

            signal:
              AbortSignal.timeout(
                7000
              )

          }
        );


      if (!response.ok) {

        console.warn(
          `[Places] Nominatim HTTP ${response.status}`
        );

        continue;
      }


      const data =
        await response.json();


      if (
        Array.isArray(data)
      ) {

        results.push(
          ...data
        );
      }


      if (
        results.length >= 40
      ) {
        break;
      }


    } catch (error) {

      console.warn(
        `[Places] Nominatim search failed: ${search}`,
        error.message
      );
    }
  }


  return results;
}


/* =========================================================
   NORMALIZE NOMINATIM RESULTS
========================================================= */

function normalizeNominatimPlaces(
  results,
  category,
  center
) {

  const seen = new Set();

  const maxDistance =
    FALLBACK_MAX_DISTANCE[category] || 15;

  const destinationWords =
    cleanText(center?.displayName)
      .split(',')
      .map(word =>
        word.trim().toLowerCase()
      )
      .filter(Boolean);

  return results
    .map((item, index) => {

      const latitude = Number(item?.lat);
      const longitude = Number(item?.lon);

      if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude)
      ) {
        return null;
      }

      const name =
        cleanText(
          item?.name ||
          item?.display_name?.split(',')[0]
        );

      if (!name) {
        return null;
      }

      /* =====================================================
         GENERIC / DESTINATION NAME FILTER
      ===================================================== */

      if (isGenericName(name)) {
        return null;
      }

      if (
        destinationWords.includes(
          name.trim().toLowerCase()
        )
      ) {
        return null;
      }

      /* =====================================================
         OSM TYPE / CLASS
      ===================================================== */

      const itemType =
        cleanText(item?.type).toLowerCase();

      const itemClass =
        cleanText(item?.class).toLowerCase();

      /* =====================================================
         STRICT CATEGORY FILTERS
      ===================================================== */

      /*
        RESTAURANT
      */

      if (category === 'restaurant') {

        const validRestaurantTypes = new Set([
          'restaurant',
          'cafe',
          'fast_food',
          'food_court',
          'bar',
          'pub',
          'biergarten',
          'ice_cream'
        ]);

        if (
          !validRestaurantTypes.has(itemType)
        ) {
          return null;
        }
      }

      /*
        SHOPPING
      */

      if (category === 'shopping') {

        const validShoppingTypes = new Set([
          'mall',
          'supermarket',
          'department_store',
          'market',
          'marketplace',
          'convenience',
          'general',
          'clothes',
          'shoes',
          'jewelry',
          'electronics',
          'furniture',
          'books',
          'gift',
          'beauty',
          'cosmetics',
          'bag',
          'sports',
          'variety_store'
        ]);

        const validShoppingClasses = new Set([
          'shop',
          'marketplace'
        ]);

        if (
          !validShoppingTypes.has(itemType) &&
          !validShoppingClasses.has(itemClass)
        ) {
          return null;
        }
      }

      /*
        ATTRACTION
      */

      if (category === 'attraction') {

        const validAttractionTypes = new Set([
          'attraction',
          'museum',
          'viewpoint',
          'monument',
          'memorial',
          'historic',
          'castle',
          'ruins',
          'archaeological_site',
          'artwork',
          'gallery',
          'theme_park',
          'zoo',
          'aquarium'
        ]);

        const validAttractionClasses = new Set([
          'tourism',
          'historic'
        ]);

        if (
          !validAttractionTypes.has(itemType) &&
          !validAttractionClasses.has(itemClass)
        ) {
          return null;
        }

        /*
          Never allow residential / transport /
          commercial objects to appear as attractions.
        */

        const blockedAttractionTypes = new Set([
          'apartments',
          'residential',
          'house',
          'building',
          'yes',
          'parking',
          'parking_entrance',
          'bus_stop',
          'station',
          'subway_entrance',
          'railway',
          'taxi',
          'fuel',
          'bench',
          'waste_basket'
        ]);

        if (
          blockedAttractionTypes.has(itemType)
        ) {
          return null;
        }
      }

      /*
        HOTEL
      */

      if (category === 'hotel') {

        const validHotelTypes = new Set([
          'hotel',
          'hostel',
          'guest_house',
          'motel',
          'resort',
          'apartment'
        ]);

        if (
          !validHotelTypes.has(itemType) &&
          itemClass !== 'tourism'
        ) {
          return null;
        }
      }

      /*
        HOSPITAL
      */

      if (category === 'hospital') {

        const validHospitalTypes = new Set([
          'hospital',
          'clinic',
          'doctors',
          'health_centre'
        ]);

        if (
          !validHospitalTypes.has(itemType)
        ) {
          return null;
        }
      }

      /*
        ATM
      */

      if (category === 'atm') {

        if (
          itemType !== 'atm' &&
          itemType !== 'bank'
        ) {
          return null;
        }
      }

      /* =====================================================
         DISTANCE
      ===================================================== */

      const distance =
        distanceKm(
          center.lat,
          center.lon,
          latitude,
          longitude
        );

      if (
        distance === null ||
        distance > maxDistance
      ) {
        return null;
      }

      /* =====================================================
         DUPLICATE FILTER
      ===================================================== */

      const duplicateKey =
        `${name.toLowerCase()}-${latitude.toFixed(4)}-${longitude.toFixed(4)}`;

      if (seen.has(duplicateKey)) {
        return null;
      }

      seen.add(duplicateKey);

      /* =====================================================
         DESCRIPTION
      ===================================================== */

      let description = '';

      if (category === 'restaurant') {
        description =
          itemType ||
          itemClass ||
          'Food & dining';
      }

      else if (category === 'shopping') {
        description =
          itemType ||
          itemClass ||
          'Shopping';
      }

      else if (category === 'attraction') {
        description =
          itemType ||
          itemClass ||
          'Tourist attraction';
      }

      else if (category === 'hotel') {
        description =
          itemType ||
          itemClass ||
          'Accommodation';
      }

      else if (category === 'hospital') {
        description =
          itemType ||
          itemClass ||
          'Healthcare';
      }

      else {
        description = 'ATM';
      }

      /* =====================================================
         QUALITY SCORE
      ===================================================== */

      let score = 30;

      if (item?.display_name) {
        score += 5;
      }

      if (item?.type) {
        score += 5;
      }

      if (item?.class) {
        score += 5;
      }

      /*
        Restaurant quality
      */

      if (category === 'restaurant') {

        if (itemType === 'restaurant') {
          score += 30;
        }

        else if (itemType === 'cafe') {
          score += 20;
        }

        else if (itemType === 'fast_food') {
          score += 15;
        }
      }

      /*
        Shopping quality
      */

      if (category === 'shopping') {

        if (itemType === 'mall') {
          score += 30;
        }

        else if (
          itemType === 'market' ||
          itemType === 'marketplace'
        ) {
          score += 25;
        }

        else if (
          itemType === 'supermarket' ||
          itemType === 'department_store'
        ) {
          score += 20;
        }

        else if (itemClass === 'shop') {
          score += 15;
        }
      }

      /*
        Attraction quality
      */

      if (category === 'attraction') {

        if (itemType === 'attraction') {
          score += 30;
        }

        else if (itemType === 'museum') {
          score += 30;
        }

        else if (itemType === 'monument') {
          score += 28;
        }

        else if (itemType === 'memorial') {
          score += 25;
        }

        else if (itemType === 'viewpoint') {
          score += 25;
        }

        else if (itemType === 'historic') {
          score += 25;
        }

        if (itemClass === 'tourism') {
          score += 15;
        }

        if (itemClass === 'historic') {
          score += 10;
        }
      }

      /*
        Hotel quality
      */

      if (category === 'hotel') {

        if (itemType === 'hotel') {
          score += 30;
        }

        else if (itemType === 'hostel') {
          score += 25;
        }

        else if (itemType === 'guest_house') {
          score += 20;
        }
      }

      /*
        Hospital quality
      */

      if (category === 'hospital') {

        if (itemType === 'hospital') {
          score += 30;
        }

        else if (itemType === 'clinic') {
          score += 20;
        }
      }

      /*
        Distance score
      */

      score += Math.max(
        0,
        20 - Math.min(distance, 20)
      );

      return {

        id:
          `nominatim-${category}-${index}-${latitude}-${longitude}`,

        name,

        type:
          category,

        latitude,

        longitude,

        dist:
          distance,

        rating:
          null,

        desc:
          description,

        address:
          cleanText(
            item?.display_name
          ),

        phone:
          '',

        website:
          '',

        openingHours:
          '',

        cuisine:
          '',

        shopType:
          '',

        score
      };

    })

    .filter(Boolean)

    .sort((a, b) => {

      const scoreDifference =
        Number(b.score || 0) -
        Number(a.score || 0);

      if (scoreDifference !== 0) {
        return scoreDifference;
      }

      return (
        (a.dist ?? 9999) -
        (b.dist ?? 9999)
      );
    })

    .slice(0, 12);
}

/* =========================================================
   REMOVE DUPLICATES
========================================================= */

function removeDuplicates(
  places
) {

  const unique =
    new Map();


  for (
    const place of places
  ) {

    const name =
      cleanText(
        place?.name
      ).toLowerCase();


    const latitude =
      Number(
        place?.latitude
      );


    const longitude =
      Number(
        place?.longitude
      );


    const key =
      `${name}-${latitude.toFixed(4)}-${longitude.toFixed(4)}`;


    if (
      !unique.has(key)
    ) {

      unique.set(
        key,
        place
      );
    }
  }


  return Array.from(
    unique.values()
  );
}


/* =========================================================
   RANK PLACES
========================================================= */

function rankPlaces(
  places
) {

  return places.sort(
    (a, b) => {

      const scoreA =
        Number(
          a?.score || 0
        );


      const scoreB =
        Number(
          b?.score || 0
        );


      /*
        Quality first.
      */

      if (
        scoreA !== scoreB
      ) {

        return (
          scoreB -
          scoreA
        );
      }


      /*
        Then nearest.
      */

      return (
        (a?.dist ?? 9999) -
        (b?.dist ?? 9999)
      );
    }
  );
}


/* =========================================================
   MAIN ROUTE
========================================================= */

router.get(
  '/:city',
  async (
    req,
    res
  ) => {

    try {

      const city =
        cleanText(
          req.params.city
        );


      const category =
        cleanText(
          req.query.category,
          'restaurant'
        ).toLowerCase();


      /* =====================================================
         VALIDATION
      ===================================================== */

      if (!city) {

        return res
          .status(400)
          .json({

            error:
              'Destination is required'

          });
      }


      if (
        !CATEGORY_FILTERS[
          category
        ]
      ) {

        return res
          .status(400)
          .json({

            error:
              `Unsupported category: ${category}`,

            supportedCategories:
              Object.keys(
                CATEGORY_FILTERS
              )

          });
      }


      /* =====================================================
         CACHE
      ===================================================== */

      const cacheKey =
        `${city.toLowerCase()}::${category}`;


      const cached =
        placesCache.get(
          cacheKey
        );


      if (
        cached &&
        Date.now() -
          cached.createdAt <
            CACHE_TIME
      ) {

        return res.json({

          ...cached.result,

          cached:
            true

        });
      }


      /* =====================================================
         GEOCODE
      ===================================================== */

      console.log(
        `[Places] Geocoding ${city}`
      );


      const coordinates =
        await geocode(
          city
        );


      if (!coordinates) {

        return res
          .status(404)
          .json({

            error:
              `Location not found: ${city}`

          });
      }


      console.log(
        `[Places] Coordinates: ${coordinates.lat}, ${coordinates.lon}`
      );


      /* =====================================================
         BUILD OVERPASS QUERY
      ===================================================== */

      const radius =
        CATEGORY_RADIUS[
          category
        ] || 5000;


      const filter =
        CATEGORY_FILTERS[
          category
        ]

          .replaceAll(
            'RADIUS',
            radius
          )

          .replaceAll(
            'LAT',
            coordinates.lat
          )

          .replaceAll(
            'LON',
            coordinates.lon
          );


      const query = `

        [out:json][timeout:12];

        (
          ${filter}
        );

        out center tags;

      `;


      /* =====================================================
         STEP 1 — OVERPASS
      ===================================================== */

      let places = [];


      const elements =
        await fetchOverpass(
          query
        );


      if (
        elements.length > 0
      ) {

        places =
          elements

            .map(
              element =>
                normalizePlace(
                  element,
                  category,
                  coordinates
                )
            )

            .filter(
              place =>
                place &&
                place.name &&
                Number.isFinite(
                  place.latitude
                ) &&
                Number.isFinite(
                  place.longitude
                )
            );


        console.log(
          `[Places] Overpass normalized ${places.length} places`
        );
      }


      /* =====================================================
         STEP 2 — NOMINATIM FALLBACK
      ===================================================== */

      if (
        places.length === 0
      ) {

        console.warn(
          `[Places] Overpass returned no ${category} places for ${city}`
        );


        const nominatimResults =
          await searchNominatimPlaces(
            city,
            category,
            coordinates
          );


        places =
          normalizeNominatimPlaces(
            nominatimResults,
            category,
            coordinates
          );


        console.log(
          `[Places] Nominatim fallback returned ${places.length} places`
        );
      }


      /* =====================================================
         REMOVE DUPLICATES
      ===================================================== */

      places =
        removeDuplicates(
          places
        );


      /* =====================================================
         RANK
      ===================================================== */

      places =
        rankPlaces(
          places
        );


      /* =====================================================
         TOP 12
      ===================================================== */

      places =
        places

          .slice(
            0,
            12
          )

          .map(
            place => {

              /*
                score is internal.
                Never expose it.
              */

              const {
                score,
                ...cleanPlace
              } = place;


              return cleanPlace;

            }
          );


      /* =====================================================
         FINAL RESPONSE
      ===================================================== */

      const result = {

        city,

        category,

        count:
          places.length,

        places,

        items:
          places,

        source:
          places.length > 0
            ? 'OpenStreetMap'
            : 'none',

        destination: {

          latitude:
            coordinates.lat,

          longitude:
            coordinates.lon,

          name:
            coordinates.displayName

        }

      };


      /* =====================================================
         CACHE SUCCESSFUL RESULTS
      ===================================================== */

      if (
        places.length > 0
      ) {

        placesCache.set(

          cacheKey,

          {

            result,

            createdAt:
              Date.now()

          }

        );


        setTimeout(
          () => {

            placesCache.delete(
              cacheKey
            );

          },
          CACHE_TIME
        );
      }


      return res.json(
        result
      );


    } catch (error) {

      console.error(
        '[Places]',
        error.message
      );


      return res
        .status(502)
        .json({

          error:
            'Unable to load nearby places',

          message:
            cleanText(
              error?.message,
              'Unknown places error'
            )

        });
    }
  }
);


export default router;