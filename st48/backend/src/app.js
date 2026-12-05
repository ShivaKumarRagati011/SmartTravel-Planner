import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import authRoutes       from './routes/auth.routes.js';
import userRoutes       from './routes/user.routes.js';
import dashboardRoutes  from './routes/dashboard.routes.js';
import weatherRoutes    from './routes/weather.routes.js';
import placesRoutes     from './routes/places.routes.js';
import budgetRoutes     from './routes/budget.routes.js';
import routeRoutes      from './routes/routes.routes.js';
import tripsRoutes      from './routes/trips.routes.js';
import bookingsRoutes   from './routes/bookings.routes.js';
import favRoutes        from './routes/favourites.routes.js';
import groupsRoutes     from './routes/groups.routes.js';
import emergencyRoutes  from './routes/emergency.routes.js';
import smartPlanRoutes   from './routes/smart-plan.routes.js';
import dataRoutes       from './routes/index.routes.js';

import { apiLimiter } from './middleware/rateLimit.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: true, credentials: true }));
app.use(morgan('dev'));
app.use(express.json({ limit: '4mb' }));
app.use('/api', apiLimiter);

app.get('/', (req, res) =>
  res.json({ name: 'SmartTravel API', version: '2.0.0' })
);

app.get('/health', (req, res) =>
  res.json({ ok: true, ts: Date.now() })
);

app.use('/api/auth',       authRoutes);
app.use('/api/user',       userRoutes);
app.use('/api/dashboard',  dashboardRoutes);
app.use('/api/weather',    weatherRoutes);
app.use('/api/places',     placesRoutes);
app.use('/api/budget',     budgetRoutes);
app.use('/api/routes',     routeRoutes);
app.use('/api/trips',      tripsRoutes);
app.use('/api/bookings',   bookingsRoutes);
app.use('/api/favourites', favRoutes);
app.use('/api/groups',     groupsRoutes);
app.use('/api/emergency',  emergencyRoutes);
app.use('/api/smart-plan',  smartPlanRoutes);

app.use('/api', dataRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;