import { Router } from 'express';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const data = require('../data/emergency.json');

const router = Router();

router.get('/', (req, res) => {
  const list = Object.entries(data).map(([code, info]) => ({ code, country: info.country, national: info.national }));
  res.json({ countries: list });
});

router.get('/:country', (req, res) => {
  const key = req.params.country.toUpperCase();
  const byCode = data[key];
  if (byCode) return res.json(byCode);
  const byName = Object.values(data).find(c => c.country.toLowerCase() === req.params.country.toLowerCase());
  if (byName) return res.json(byName);
  res.status(404).json({ error: 'Country not found: ' + req.params.country });
});

export default router;
