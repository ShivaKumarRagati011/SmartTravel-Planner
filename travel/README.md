# SmartTravel V4

Clean structure for the Smart Travel Planner college project.

## Structure

- `backend/` — Node.js + Express + MongoDB API
- `frontend/` — HTML/CSS/JavaScript pages

## First setup

1. Open this folder in VS Code.
2. Open a terminal at the project root.
3. Create `backend/.env` by copying `backend/.env.example`.
4. Make sure MongoDB is running.
5. Run:

```powershell
npm run install:backend
npm run dev
```

The root command automatically runs the backend inside `backend`, so you do **not** need to manually `cd backend`.

## Main V4 planner behavior

- Any origin → any destination.
- Destination-specific itinerary; no Goa fallback for London/Paris.
- Selected-date weather card in `planner.html`.
- Forecast is shown only when the weather provider has that date available.
- International routes warn against treating car as the default and recommend flight.
- International itinerary can show hotel → local transfer → airport → flight → arrival transfer → hotel.

## Important

Live weather, live places, geocoding and routing require internet access. Do not put real secrets in GitHub. Keep `backend/.env` private.
