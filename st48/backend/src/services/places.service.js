const CITY_COORDS = {
  Goa: { lat: 15.4909, lon: 73.8278 },
  Manali: { lat: 32.2396, lon: 77.1887 },
  Kerala: { lat: 10.8505, lon: 76.2711 },
  Mumbai: { lat: 19.0760, lon: 72.8777 },
  Delhi: { lat: 28.6139, lon: 77.2090 },
  Bangalore: { lat: 12.9716, lon: 77.5946 },
  Jaipur: { lat: 26.9124, lon: 75.7873 },
  Hyderabad: { lat: 17.3850, lon: 78.4867 },
  Pune: { lat: 18.5204, lon: 73.8567 }
};

const CATEGORY_FILTERS = {
  restaurant: `
    node["amenity"="restaurant"](around:3000,LAT,LON);
    way["amenity"="restaurant"](around:3000,LAT,LON);
  `,

  attraction: `
    node["tourism"~"attraction|museum|viewpoint|zoo|theme_park"](around:3000,LAT,LON);
    way["tourism"~"attraction|museum|viewpoint|zoo|theme_park"](around:3000,LAT,LON);
  `,

  hotel: `
    node["tourism"="hotel"](around:3000,LAT,LON);
    way["tourism"="hotel"](around:3000,LAT,LON);
  `,

  hospital: `
    node["amenity"="hospital"](around:3000,LAT,LON);
    way["amenity"="hospital"](around:3000,LAT,LON);
  `,

  atm: `
    node["amenity"="atm"](around:3000,LAT,LON);
  `
};


// ============================================
// FALLBACK DATA
// ============================================

const FALLBACK_PLACES = {

  Goa: {

    restaurant: [
      {
        id: "goa-r1",
        name: "Ice Cube",
        latitude: 15.4641285,
        longitude: 73.8061277,
        address: "Goa"
      },
      {
        id: "goa-r2",
        name: "Fisherman's Wharf",
        latitude: 15.4500,
        longitude: 73.9167,
        address: "Goa"
      },
      {
        id: "goa-r3",
        name: "Thalassa",
        latitude: 15.6178,
        longitude: 73.7389,
        address: "Goa"
      },
      {
        id: "goa-r4",
        name: "Britto's",
        latitude: 15.5557,
        longitude: 73.7517,
        address: "Baga, Goa"
      },
      {
        id: "goa-r5",
        name: "Viva Panjim",
        latitude: 15.4989,
        longitude: 73.8278,
        address: "Panaji, Goa"
      }
    ],

    attraction: [
      {
        id: "goa-a1",
        name: "Baga Beach",
        latitude: 15.5557,
        longitude: 73.7517,
        address: "Baga, Goa"
      },
      {
        id: "goa-a2",
        name: "Calangute Beach",
        latitude: 15.5440,
        longitude: 73.7550,
        address: "Calangute, Goa"
      },
      {
        id: "goa-a3",
        name: "Fort Aguada",
        latitude: 15.4920,
        longitude: 73.7739,
        address: "Candolim, Goa"
      },
      {
        id: "goa-a4",
        name: "Basilica of Bom Jesus",
        latitude: 15.5009,
        longitude: 73.9110,
        address: "Old Goa"
      }
    ],

    hotel: [
      {
        id: "goa-h1",
        name: "Taj Exotica Resort",
        latitude: 15.2734,
        longitude: 73.9187,
        address: "Benaulim, Goa"
      },
      {
        id: "goa-h2",
        name: "Taj Holiday Village",
        latitude: 15.5106,
        longitude: 73.7716,
        address: "Candolim, Goa"
      }
    ],

    hospital: [
      {
        id: "goa-hp1",
        name: "Goa Medical College",
        latitude: 15.4997,
        longitude: 73.9145,
        address: "Bambolim, Goa"
      },
      {
        id: "goa-hp2",
        name: "Manipal Hospital Goa",
        latitude: 15.4770,
        longitude: 73.8270,
        address: "Goa"
      }
    ],

    atm: [
      {
        id: "goa-atm1",
        name: "ATM - SBI",
        latitude: 15.4980,
        longitude: 73.8270,
        address: "Panaji, Goa"
      },
      {
        id: "goa-atm2",
        name: "ATM - HDFC Bank",
        latitude: 15.4900,
        longitude: 73.8200,
        address: "Panaji, Goa"
      }
    ]

  }

};


// ============================================
// NORMALIZE PLACES
// ============================================

function normalizePlaces(elements, category) {

  return (elements || [])

    .filter(place =>
      place.tags &&
      place.tags.name
    )

    .slice(0, 12)

    .map(place => {

      const tags = place.tags || {};

      return {

        id: place.id,

        name: tags.name,

        type: category,

        latitude:
          place.lat ??
          place.center?.lat ??
          null,

        longitude:
          place.lon ??
          place.center?.lon ??
          null,

        address: [
          tags["addr:housenumber"],
          tags["addr:street"],
          tags["addr:suburb"],
          tags["addr:city"]
        ]
          .filter(Boolean)
          .join(", "),

        phone:
          tags.phone ||
          tags["contact:phone"] ||
          "",

        website:
          tags.website ||
          tags["contact:website"] ||
          "",

        openingHours:
          tags.opening_hours ||
          ""

      };

    });

}


// ============================================
// GET FALLBACK
// ============================================

function getFallbackPlaces(city, category) {

  const cityData =
    FALLBACK_PLACES[city];

  if (!cityData) {
    return [];
  }

  const places =
    cityData[category] || [];

  return places.map(place => ({
    ...place,
    type: category,
    phone: "",
    website: "",
    openingHours: ""
  }));

}


// ============================================
// MAIN FUNCTION
// ============================================

export async function getNearbyPlaces(
  city,
  category = "restaurant"
) {

  const coords =
    CITY_COORDS[city];

  if (!coords) {

    throw new Error(
      `Nearby places are not available for ${city}`
    );

  }


  const filter =
    CATEGORY_FILTERS[category] ||
    CATEGORY_FILTERS.restaurant;


  const query = `
    [out:json][timeout:10];

    (
      ${filter
        .replace(/LAT/g, coords.lat)
        .replace(/LON/g, coords.lon)}
    );

    out center tags;
  `;


  // ==========================================
  // TRY PUBLIC OVERPASS API
  // ==========================================

  const url =
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter?data=" +
    encodeURIComponent(query);


  try {

    console.log(
      `[Places] Searching ${city} - ${category}`
    );


    const response = await fetch(url, {

      method: "GET",

      headers: {
        "User-Agent":
          "SmartTravelPlanner/1.0"
      }

    });

if (response.ok) {

  const text = await response.text();

  let data;

  try {
    data = JSON.parse(text);
  } catch (error) {
    console.warn(
      "[Places] Invalid JSON from external API"
    );
    data = null;
  }

  if (!data) {
    throw new Error("Invalid response from Places API");
  }


      const places =
        normalizePlaces(
          data.elements,
          category
        );


      if (places.length > 0) {

        console.log(
          `[Places] API returned ${places.length} places`
        );


        return {

          city,

          category,

          count:
            data.elements?.length || places.length,

          places

        };

      }

    }


    console.warn(
      `[Places] External API returned ${response.status}`
    );


  } catch (error) {

    console.warn(
      "[Places] External API unavailable:",
      error.message
    );

  }


  // ==========================================
  // FALLBACK
  // ==========================================

  const fallback =
    getFallbackPlaces(
      city,
      category
    );


  console.log(
    `[Places] Using fallback data: ${fallback.length} places`
  );


  return {

    city,

    category,

    count: fallback.length,

    source: "fallback",

    places: fallback

  };

}