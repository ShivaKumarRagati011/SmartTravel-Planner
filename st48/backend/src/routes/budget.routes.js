import { Router } from 'express';
import { estimateBudget } from '../services/budget.service.js';
const router = Router();

router.post('/estimate', async (req, res, next) => {
  try { res.json(await estimateBudget(req.body)); } catch (e) { next(e); }
});
export default router;
