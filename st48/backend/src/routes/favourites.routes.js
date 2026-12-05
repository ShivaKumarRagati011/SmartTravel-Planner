import { Router } from 'express';
import Favourite from '../models/Favourite.js';
import { auth } from '../middleware/auth.js';
import { ApiError } from '../utils/ApiError.js';

const router = Router();
router.use(auth);

router.get('/', async (req, res, next) => {
  try {
    const favourites = await Favourite.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json({ favourites, items: favourites });
  } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  try {
    const { clientId, itemId, name, location, image, price, rating, tag, type } = req.body || {};
    if (!name) throw ApiError.badRequest('name is required');

    const idToMatch = clientId || itemId;
    if (idToMatch) {
      const existing = await Favourite.findOne({ userId: req.user.id, clientId: idToMatch });
      if (existing) return res.json({ favourite: existing, added: true });
    }

    const favourite = await Favourite.create({
      userId: req.user.id,
      clientId: idToMatch || undefined,
      name,
      location: location || '',
      image: image || '',
      price: price || 0,
      rating: rating || 0,
      tag: tag || '',
      type: type || 'destinations'
    });

    res.status(201).json({ favourite, added: true });
  } catch (e) { next(e); }
});

/* ── NEW: /toggle — what explore.html and destination.html call ── */
router.post('/toggle', async (req, res, next) => {
  try {
    const { itemId, clientId, name, location, image, price, rating, tag, type } = req.body || {};
    const idToMatch = clientId || itemId;

    if (!idToMatch) throw ApiError.badRequest('itemId or clientId required');

    const existing = await Favourite.findOne({ userId: req.user.id, clientId: idToMatch });

    if (existing) {
      await Favourite.deleteOne({ _id: existing._id });
      return res.json({ added: false, removed: true });
    }

    if (!name) throw ApiError.badRequest('name is required to add favourite');

    const favourite = await Favourite.create({
      userId: req.user.id,
      clientId: idToMatch,
      name,
      location: location || '',
      image: image || '',
      price: price || 0,
      rating: rating || 0,
      tag: tag || '',
      type: type || 'destinations'
    });

    res.json({ added: true, favourite });
  } catch (e) { next(e); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const r = await Favourite.deleteOne({ _id: req.params.id, userId: req.user.id });
    if (!r.deletedCount) throw ApiError.notFound();
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;