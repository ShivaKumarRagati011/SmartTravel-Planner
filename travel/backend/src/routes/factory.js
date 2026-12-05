import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { ApiError } from '../utils/ApiError.js';
import Trip from '../models/Trip.js';

export function crudRouter(Model, options = {}) {
  const router = Router();
  router.use(auth);

  const { autoLinkTrip = false, recalcSpent = false } = options;

  async function latestTripId(userId) {
    try {
      const trip = await Trip.findOne({ userId }).sort({ createdAt: -1 });
      if (!trip) return '';
      return trip.clientId || trip._id.toString();
    } catch { return ''; }
  }

  async function recalc(ids) {
    if (!recalcSpent) return;
    const unique = [...new Set((ids || []).filter(Boolean))];
    for (const id of unique) {
      try { await Trip.recalcSpent(id); } catch {}
    }
  }

  router.get('/', async (req, res, next) => {
    try {
      const items = await Model.find({ userId: req.user.id }).sort({ createdAt: -1 });
      res.json({ items });
    } catch (e) { next(e); }
  });

  router.post('/', async (req, res, next) => {
    try {
      const payload = { ...req.body, userId: req.user.id };

      if (autoLinkTrip && !payload.tripId) {
        payload.tripId = await latestTripId(req.user.id);
      }

      if (payload.clientId) {
        const existing = await Model.findOne({ userId: req.user.id, clientId: payload.clientId });
        if (existing) {
          Object.assign(existing, payload);
          await existing.save();
          await recalc([existing.tripId]);
          return res.json({ item: existing });
        }
      }

      const item = await Model.create(payload);
      await recalc([item.tripId]);
      res.status(201).json({ item });
    } catch (e) { next(e); }
  });

  router.put('/', async (req, res, next) => {
    try {
      const list = Array.isArray(req.body) ? req.body : (req.body.items || []);

      const beforeTrips = recalcSpent
        ? await Model.distinct('tripId', { userId: req.user.id })
        : [];

      await Model.deleteMany({ userId: req.user.id });

      let fallbackTrip = '';
      if (autoLinkTrip) fallbackTrip = await latestTripId(req.user.id);

      const docs = list.map(x => {
        const doc = { ...x, userId: req.user.id };
        if (autoLinkTrip && !doc.tripId) doc.tripId = fallbackTrip;
        return doc;
      });

      const inserted = await Model.insertMany(docs);

      const afterTrips = recalcSpent
        ? inserted.map(d => d.tripId).filter(Boolean)
        : [];

      await recalc([...beforeTrips, ...afterTrips]);

      res.json({ items: inserted });
    } catch (e) { next(e); }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      const item = await Model.findOne({ _id: req.params.id, userId: req.user.id });
      if (!item) throw ApiError.notFound();
      res.json({ item });
    } catch (e) { next(e); }
  });

  router.patch('/:id', async (req, res, next) => {
    try {
      const item = await Model.findOneAndUpdate(
        { _id: req.params.id, userId: req.user.id },
        req.body,
        { new: true }
      );
      if (!item) throw ApiError.notFound();
      await recalc([item.tripId]);
      res.json({ item });
    } catch (e) { next(e); }
  });

  router.delete('/:id', async (req, res, next) => {
    try {
      const existing = await Model.findOne({ _id: req.params.id, userId: req.user.id });
      const tripId = existing?.tripId || '';

      const r = await Model.deleteOne({ _id: req.params.id, userId: req.user.id });
      if (!r.deletedCount) throw ApiError.notFound();

      await recalc([tripId]);
      res.json({ ok: true });
    } catch (e) { next(e); }
  });

  return router;
}