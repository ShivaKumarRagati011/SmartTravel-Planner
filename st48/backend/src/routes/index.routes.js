import { Router } from 'express';
import { crudRouter } from './factory.js';

import destinationsRoutes from './destinations.routes.js';
import placesRoutes from './places.routes.js';

import Expense from '../models/Expense.js';
import Packing from '../models/Packing.js';
import Itinerary from '../models/Itinerary.js';
import Gallery from '../models/Gallery.js';
import Note from '../models/Note.js';

const router = Router();

/* Public reads */
router.use('/destinations', destinationsRoutes);
router.use('/places', placesRoutes);

/* Expense — auto-link to latest trip + recalc Trip.spent */
router.use('/expenses', crudRouter(Expense, {
  autoLinkTrip: true,
  recalcSpent: true
}));

/* Packing / Itinerary — auto-link */
router.use('/packing',   crudRouter(Packing,   { autoLinkTrip: true }));
router.use('/itinerary', crudRouter(Itinerary, { autoLinkTrip: true }));

/* No trip link */
router.use('/gallery', crudRouter(Gallery));
router.use('/notes',   crudRouter(Note));

export default router;