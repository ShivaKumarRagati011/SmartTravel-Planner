# SmartTravel V4.8 — Windows PowerShell run guide

## One-time setup

1. Install Node.js (LTS) and make sure MongoDB is running locally.
2. Open PowerShell in this project folder.
3. Install backend dependencies:

```powershell
npm run install:backend
```

## Start the backend (PowerShell window 1)

```powershell
npm run dev:backend
```

Expected startup messages include `MongoDB connected` and `API running on http://localhost:5000`. Check `http://localhost:5000/health` for the health response.

## Start the frontend (PowerShell window 2)

```powershell
cd frontend
npm run dev
```

Open `http://localhost:3000/index.html`. The dedicated itinerary page is `http://localhost:3000/itinerary.html`; it needs a starting point and destination passed from the planner.

## Port 5000 already in use

Find the process ID (PID):

```powershell
netstat -ano | findstr :5000
```

Inspect the PID before stopping anything:

```powershell
Get-Process -Id <PID>
```

If it is an old SmartTravel Node process that you started, stop only that PID:

```powershell
Stop-Process -Id <PID>
```

Then run `npm run dev:backend` again. Do not stop an unfamiliar process.

## Notes

- Backend configuration is in `backend/.env`; keep secrets private.
- The frontend calls the backend on the same hostname at port 5000.
- The frontend `dev` script serves static HTML/CSS/JS; it does not start the backend. Run both terminals separately.
