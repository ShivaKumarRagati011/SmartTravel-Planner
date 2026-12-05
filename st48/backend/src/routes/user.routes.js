import { Router } from 'express';
import User from '../models/User.js';
import { auth } from '../middleware/auth.js';
import { ApiError } from '../utils/ApiError.js';

const router = Router();
router.use(auth);

router.get('/profile', async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) throw ApiError.notFound();
    res.json({ user });
  } catch (e) { next(e); }
});

router.patch('/profile', async (req, res, next) => {
  try {
    const allowed = ['name', 'phone', 'city', 'preference'];
    const update = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) update[k] = req.body[k]; });

    const user = await User.findByIdAndUpdate(req.user.id, update, { new: true });
    if (!user) throw ApiError.notFound();
    res.json({ user });
  } catch (e) { next(e); }
});

router.get('/settings', async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) throw ApiError.notFound();
    res.json({ settings: user.settings || {} });
  } catch (e) { next(e); }
});

router.put('/settings', async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: { settings: req.body } },
      { new: true }
    );
    if (!user) throw ApiError.notFound();
    res.json({ settings: user.settings });
  } catch (e) { next(e); }
});

export default router;
