# SmartTravel V4.5

This build focuses on the Smart Planner:
- Weather shown directly on planner.html for the selected destination/date.
- Explicit **Confirm & Reload Itinerary** button.
- Itinerary is generated from the current origin, destination, dates, days and transport.
- No global Goa itinerary fallback.
- International routes show hotel → local transfer → airport → flight/rail → arrival transfer → hotel.
- Smart Plan returns real nearby attractions when the live OpenStreetMap/Overpass service responds, with a destination-specific generic fallback.
- Nearby Places does not substitute Goa for unknown destinations.
- Safer numeric handling prevents `toFixed`/undefined rendering crashes.
- Dashboard button remains available from the planner.

Run from the project root:

```powershell
npm run install:backend
npm run dev
```

Then open `frontend/planner.html` with Live Server. Use a hard refresh after switching builds.


V4.6 planner fixes: destination-only nearby places, no Goa fallback, dynamic itinerary refresh, dashboard weather without Goa default, robust Overpass retries.
