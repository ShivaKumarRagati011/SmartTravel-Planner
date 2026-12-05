# SmartTravel V4.8 — Itinerary and Map fixes

This update addresses two usability issues:

- Planner and Map View now offer place suggestions while typing (OpenStreetMap Nominatim).
- The map's road-distance request uses the same hostname as the frontend, rather than hard-coding `localhost`.
- The dedicated itinerary starts loading without waiting for sidebar/profile initialization to finish.
- The itinerary can restore trip details from `st_active_itinerary_request` if the URL query parameters are missing.

## Run in PowerShell

Terminal 1 (from the `st48` project root):

```powershell
npm run install:backend
npm run dev:backend
```

Terminal 2:

```powershell
cd frontend
npm run dev
```

Open `http://localhost:3000/planner.html`, enter/select a starting place and destination, choose dates, then click **Generate Day-wise Itinerary**.

Open `http://localhost:3000/map.html` to enter/select a start and destination and click **Calculate Route**.

## Notes

- Keep MongoDB running and keep both terminals open.
- If port 5000 is occupied, inspect it with `netstat -ano | findstr :5000` and stop only a process you recognize as an old SmartTravel backend.
- Place suggestions require internet access. If suggestions are unavailable, manually type a city/place name and try the action again.
