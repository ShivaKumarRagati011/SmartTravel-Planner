# SmartTravel V4.2

This version fixes the Smart Planning route integration:

- `/api/smart-plan` is now implemented and mounted.
- London → Paris is treated as an international journey and recommends flight/appropriate international rail rather than car as the default.
- Day-wise itinerary is generated from the actual origin/destination instead of a global Goa itinerary.
- Nearby Places uses dynamic geocoding + OpenStreetMap Overpass for unknown cities; it no longer falls back to Goa for Paris.
- Planner calls the Smart Plan API and renders the returned route, transport decision and itinerary.
- Weather remains date-based through `/api/weather/:city/forecast` and uses the selected start date.

## Run

1. Copy `backend/.env.example` to `backend/.env` and fill your MongoDB/JWT values.
2. Open a terminal in `backend`.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open the frontend with Live Server.

Do not copy an old `planner.html`, `places.js`, or backend route file over this version.
