# SmartTravel V4.8 bug-fix pass (2026-10-23)

## Changes made
- Map View now uses CARTO Voyager tiles for a more English-friendly label presentation. Map labels may still contain local names/scripts depending on map data; a basemap cannot guarantee every label is English.
- Map View persists edited From/Destination values while typing and restores values from query parameters or saved route state.
- Planner restores previously entered route values when returning from Map View and persists typed route values.
- Planner smart-plan API URL uses the shared API base when available instead of duplicating a hard-coded URL.
- Ticket options follow the current planner route when one exists; ticket booking records only the selected transport booking and does not create a hotel booking.
- Explore destination cards handle missing/broken image URLs with a fallback image rather than showing a broken-image icon.
- Route page now lists bus/local bus, taxi/car rental, bike/scooter rental and train/metro information with a note to confirm availability and pricing with providers.

## Validation
- Node.js syntax check passed for backend/server.js.
- Checked 29 inline JavaScript blocks in HTML pages with `node --check`; zero syntax errors.
- Full end-to-end runtime tests were not performed. API availability, real booking integrations, live map labels, destination provider data, and calculation correctness still need to be tested with MongoDB and the backend running.
