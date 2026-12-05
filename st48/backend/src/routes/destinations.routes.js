import { Router } from 'express';
import { createRequire } from 'module';
import Destination from '../models/Destination.js';

const require = createRequire(import.meta.url);
const fallback = require('../data/destinations.json');

const router = Router();

/* Auto-seed if DB empty, fall back to JSON if Mongo down */
router.get('/', async (req, res, next) => {
  try {
    let list = await Destination.find({ active: true }).sort({ rating: -1 });

    if (!list.length) {
      try {
        await Destination.insertMany(fallback);
        list = await Destination.find({ active: true }).sort({ rating: -1 });
      } catch (seedErr) {
        console.warn('[Destinations] Auto-seed skipped:', seedErr.message);
      }
    }

    if (!list.length) {
      return res.json({ destinations: fallback, items: fallback, source: 'fallback' });
    }

    res.json({ destinations: list, items: list, source: 'db' });
  } catch (e) {
    console.warn('[Destinations] DB error, serving fallback:', e.message);
    res.json({ destinations: fallback, items: fallback, source: 'fallback' });
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    let d = await Destination.findById(req.params.id);
    if (!d) d = fallback.find(x => String(x._id) === String(req.params.id));
    if (!d) return res.status(404).json({ error: 'Destination not found' });
    res.json(d);
  } catch (e) {
    const d = fallback.find(x => String(x._id) === String(req.params.id));
    if (d) return res.json(d);
    res.status(404).json({ error: 'Destination not found' });
  }
});

export default router;