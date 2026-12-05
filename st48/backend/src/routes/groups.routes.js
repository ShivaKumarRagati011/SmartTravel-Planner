import { Router } from 'express';
import GroupSplit from '../models/GroupSplit.js';
import { auth } from '../middleware/auth.js';
import { ApiError } from '../utils/ApiError.js';
import { calculateSplit } from '../services/groupSplit.service.js';

const router = Router();
router.use(auth);

router.get('/', async (req, res, next) => {
  try {
    const groups = await GroupSplit.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json({ groups, items: groups });
  } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  try {
    const { clientId, tripId, members, expenses } = req.body || {};
    if (!members || !members.length) throw ApiError.badRequest('At least one member required');
    const group = await GroupSplit.create({ userId: req.user.id, clientId, tripId: tripId || '', members, expenses: expenses || [], settlements: [] });
    res.status(201).json({ group });
  } catch (e) { next(e); }
});

router.post('/calculate', async (req, res, next) => {
  try {
    const { members = [], expenses = [] } = req.body || {};
    if (!members.length) throw ApiError.badRequest('members array required');
    res.json(calculateSplit(members, expenses));
  } catch (e) { next(e); }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const group = await GroupSplit.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, req.body, { new: true });
    if (!group) throw ApiError.notFound();
    res.json({ group });
  } catch (e) { next(e); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const r = await GroupSplit.deleteOne({ _id: req.params.id, userId: req.user.id });
    if (!r.deletedCount) throw ApiError.notFound();
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
