import { Router } from 'express';
import { getCurrentWeather, getWeatherForecast } from '../services/weather.service.js';
const router = Router();

router.get('/:city', async (req, res, next) => {
  try { res.json(await getCurrentWeather(req.params.city)); } catch (e) { next(e); }
});
router.get('/:city/forecast', async (req, res, next) => {
  try { res.json(await getWeatherForecast(req.params.city, +(req.query.days || 5))); } catch (e) { next(e); }
});
export default router;
