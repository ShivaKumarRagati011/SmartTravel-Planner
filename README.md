# SmartTravel V4.8

SmartTravel is a college-project travel planner with a Node.js/Express backend, MongoDB, and an HTML/CSS/JavaScript frontend.

This README combines the project setup instructions, Windows run guide, planner documentation, map/API fixes, and bug-fix notes into one document.

## 1. Project structure

- `backend/` — Node.js + Express + MongoDB API
- `frontend/` — HTML, CSS, and JavaScript pages
- `backend/.env` — local configuration and secrets (do not commit this file)

## 2. Requirements

- Node.js LTS
- MongoDB running locally or a configured MongoDB connection
- Internet access for live weather, place lookup, geocoding, map routing, and OpenStreetMap-based attractions
- VS Code or another code editor

## 3. First-time setup (Windows PowerShell)

1. Open the project folder in VS Code.
2. Open PowerShell at the project root.
3. Create `backend/.env` by copying `backend/.env.example`.
4. Add the required MongoDB/JWT configuration values to `backend/.env`.
5. Make sure MongoDB is running.
6. Install backend dependencies:

```powershell
npm run install:backend
```

## 4. Start the project

The backend and frontend run in separate terminals. Keep both terminals open while using the application.

### Terminal 1 — backend

Run from the project root:

```powershell
npm run dev:backend
```

Expected startup messages include:

- `MongoDB connected`
- `API running on http://localhost:5000`

You can check the backend health endpoint at:

`http://localhost:5000/health`

The root `dev` script also starts the backend:

```powershell
npm run dev
```

### Terminal 2 — frontend

Run:

```powershell
cd frontend
npm run dev
```

Open the application:

- Main page: `http://localhost:3000/index.html`
- Planner: `http://localhost:3000/planner.html`
- Map: `http://localhost:3000/map.html`
- Dedicated itinerary: `http://localhost:3000/itinerary.html`

The frontend development server serves the static HTML/CSS/JavaScript files; it does not start the backend. Run both terminals separately.

## 5. Main features

### Smart Planner and itinerary

- Planner accepts an origin and destination and generates a destination-specific itinerary.
- Itinerary generation uses the current origin, destination, dates, number of days, and selected transport.
- The planner includes weather for the selected destination/date when the weather provider has that forecast date available.
- The planner includes an explicit **Confirm & Reload Itinerary** action.
- The dedicated itinerary page can restore trip details from `st_active_itinerary_request` when URL query parameters are missing.
- Itinerary loading does not need to wait for sidebar/profile initialization.
- International routes should not default to car travel; the planner can recommend flight or appropriate international rail.
- International itinerary examples may include hotel → local transfer → airport → flight/rail → arrival transfer → hotel.
- Nearby Places uses destination-specific lookup/fallback behavior and should not replace an unknown destination with Goa.

### Place suggestions, geocoding, and map

- Planner and Map View provide place suggestions while the user types.
- Place lookup uses OpenStreetMap-based services and backend endpoints.
- Map route-distance requests use the same hostname as the frontend rather than assuming `localhost`.
- The map uses standard OpenStreetMap tiles following a hotfix for CARTO Voyager tiles that returned `API KEY REQUIRED`.
- Map View and Planner preserve edited origin/destination values and can restore them from query parameters or saved route state.
- Explore destination cards use normalized destination-name slugs to open known destination details (for example, Manali and Kerala).
- Explore cards use a fallback image when a destination image URL is missing or broken.

### Map API endpoints

The backend exposes:

- `GET /api/routes/search?q=<place>` — returns place suggestions through the backend.
- `GET /api/routes/geocode?q=<place>` — resolves a typed location to coordinates and returns fields such as `lat`, `lng`, `country`, and `displayName`.
- `GET /api/routes/distance` — calculates route distance.

Example smoke-test URLs, with the backend running:

- `http://localhost:5000/api/routes/search?q=Mumbai`
- `http://localhost:5000/api/routes/geocode?q=Mumbai`

The search endpoint returns JSON containing a `results` array.

### Nearby places and weather

- Nearby Places uses dynamic geocoding and OpenStreetMap Overpass for locations outside the built-in city list.
- Real nearby attractions depend on the live OpenStreetMap/Overpass service responding; destination-specific generic fallback content may be used.
- Weather is date-based through `/api/weather/:city/forecast` and uses the selected start date.
- Forecast data is shown only when the provider has the requested date available.

### Transport, hotels, and expenses

- Ticket options follow the current planner route when one exists.
- A transport booking records only the selected transport booking; it does not automatically create a hotel booking.
- After a transport booking, the user can continue to hotel selection with the destination carried forward.
- The hotel page requires the user to choose and confirm; it does not auto-book.
- Built-in hotel data is Goa-only, so those demo listings must not be presented as hotels in another destination.
- Group Split expense cards show each participant's calculated share for equal, custom-amount, and percentage splits.
- Transport expenses are saved to local storage and use a duplicate-ID guard.
- Route information can list bus/local bus, taxi/car rental, bike/scooter rental, and train/metro options. Availability and prices must be confirmed with providers.

## 6. Troubleshooting

### Place suggestions do not appear

- Check that the internet connection is working.
- Try typing a city/place name manually and selecting a suggestion.
- Public OpenStreetMap services may rate-limit repeated requests.
- Locations outside the backend's built-in city list require internet access.

### Port 5000 is already in use

Find the process ID:

```powershell
netstat -ano | findstr :5000
```

Inspect the process before stopping it:

```powershell
Get-Process -Id <PID>
```

If it is an old SmartTravel Node process that you started, stop only that process:

```powershell
Stop-Process -Id <PID>
```

Do not stop an unfamiliar process. Then start the backend again:

```powershell
npm run dev:backend
```

### Frontend cannot reach the backend

- Confirm that the backend terminal is still running.
- Check `http://localhost:5000/health`.
- Confirm that the frontend is calling the backend on the expected hostname and port.
- Keep both frontend and backend terminals open.

### Itinerary page has no trip details

Open the itinerary page through the Planner so the origin and destination are passed along. The page can also restore saved trip details from `st_active_itinerary_request`.

## 7. Project scripts

The root `package.json` defines these scripts:

| Script | Purpose |
|---|---|
| `npm run install:backend` | Installs dependencies in `backend/` |
| `npm run dev` | Runs the backend development script |
| `npm run dev:backend` | Runs the backend development script |
| `npm run dev:frontend` | Runs the frontend development script |
| `npm start` | Starts the backend |
| `npm run seed` | Runs the backend seed script |

## 8. Important limitations and testing

- Flight, train, bus, and hotel listings described in the project notes are demo listings, not confirmed live inventory.
- Real reservations require provider integration and user confirmation.
- The hotel demo data is Goa-only and must not be treated as inventory for other destinations.
- Live weather, place search, geocoding, routing, and nearby attractions require internet access and may be limited or rate-limited by their providers.
- A map basemap cannot guarantee that every map label is displayed in English.
- The hotfixes do not guarantee worldwide geocoding or live booking-provider integration.
- Full end-to-end runtime testing with MongoDB and the backend is still required. Verify API availability, booking integrations, map labels, destination data, and calculation correctness.

A previous bug-fix pass reported that the backend server syntax check passed and 29 inline JavaScript blocks passed `node --check` with zero syntax errors. These checks do not replace end-to-end runtime testing.

## 9. Security and Git

- Keep `backend/.env` private.
- Do not commit real secrets, database credentials, or JWT values to GitHub.
- The project `.gitignore` excludes:
  - `backend/node_modules/`
  - `backend/.env`
  - `*.log`
  - `.DS_Store`

## 10. Version and fix history

This section keeps the important changes from the earlier version notes in one place.

### V4 baseline

- Clean separation between backend API and frontend pages.
- Destination-specific planner behavior.
- Selected-date weather card.
- International-route transport guidance and itinerary structure.

### V4.2

- Implemented and mounted `/api/smart-plan`.
- London → Paris is treated as an international journey and recommends flight/appropriate international rail rather than car as the default.
- Day-wise itinerary uses the actual origin and destination instead of a global Goa itinerary.
- Nearby Places uses dynamic geocoding and OpenStreetMap Overpass for unknown cities.
- Planner renders the route, transport decision, and itinerary returned by Smart Plan.
- Weather remains date-based.

### V4.5 / V4.6

- Weather appears directly on `planner.html` for the selected destination/date.
- Added **Confirm & Reload Itinerary**.
- Itinerary uses the current origin, destination, dates, days, and transport.
- Removed the global Goa itinerary fallback.
- Added international journey steps.
- Added destination-specific nearby-place fallback behavior.
- Improved numeric handling to prevent `toFixed`/undefined rendering crashes.
- Kept the Dashboard button available from the planner.
- V4.6 notes include destination-only nearby places, dynamic itinerary refresh, dashboard weather without a Goa default, and more robust Overpass retries.

### V4.8 map and itinerary fixes

- Added backend-backed map search and geocoding endpoints.
- Updated `frontend/map.html` to use the backend for suggestions and geocoding.
- Requested address details from the geocoder to support country-based route selection.
- Kept route calculation at `/api/routes/distance`.
- Added planner/map place suggestions and same-host route-distance requests.
- Improved itinerary startup and restoration from saved trip state.
- Normalized Explore destination links using destination names.
- Switched map tiles to standard OpenStreetMap tiles in the map hotfix after CARTO Voyager returned `API KEY REQUIRED`.

### 2026-10-23 follow-up fixes

- Planner origin/destination inputs show popular clickable suggestions on focus/click and support worldwide typed search.
- Transport booking can continue to hotel selection with the destination carried forward.
- Hotel selection requires user confirmation and does not auto-book.
- Goa-only hotel demo data is not shown as another destination's hotel inventory.
- Group Split cards show calculated participant shares for equal, custom, and percentage splits.
- Transport expenses are saved to local storage with duplicate-ID protection.
- Planner and Map View preserve edited route values.
- Planner Smart Plan uses the shared API base when available.
- Ticket options follow the current planner route.
- Route page includes additional local transport categories.

## 11. Development reminder

When switching project builds, use a hard refresh in the browser. Avoid copying older `planner.html`, `places.js`, or backend route files over a newer build, because that can undo the planner and route fixes.
