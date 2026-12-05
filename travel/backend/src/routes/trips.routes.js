import { Router } from 'express';
import Trip from '../models/Trip.js';
import Expense from '../models/Expense.js';
import { auth } from '../middleware/auth.js';
import { ApiError } from '../utils/ApiError.js';
import { generateItinerary } from '../services/itinerary.service.js';

const router = Router();
router.use(auth);

router.post('/calculate', async (req, res, next) => {
  try {
    const { destination = '', travelers, days,
            hotelCost = 0, transportCost = 0, foodCost = 0,
            activitiesCost = 0, otherCost = 0, budget = 0 } = req.body || {};

    const t = Number(travelers) || 1;
    const d = Number(days) || 1;
    const hotelTotal = (Number(hotelCost) || 0) * d;
    const foodTotal = (Number(foodCost) || 0) * t * d;
    const activitiesTotal = (Number(activitiesCost) || 0) * t;
    const transportationTotal = Number(transportCost) || 0;
    const otherTotal = Number(otherCost) || 0;
    const totalCost = hotelTotal + foodTotal + activitiesTotal + transportationTotal + otherTotal;
    const costPerPerson = Math.round(totalCost / t);
    const remainingBudget = (Number(budget) || 0) - totalCost;

    let budgetStatus = 'no_budget';
    if (budget > 0) {
      if (totalCost > budget) budgetStatus = 'over';
      else if (remainingBudget <= budget * 0.1) budgetStatus = 'close';
      else budgetStatus = 'under';
    }

    res.json({
      destination, travelers: t, days: d,
      hotelTotal: Math.round(hotelTotal),
      foodTotal: Math.round(foodTotal),
      activitiesTotal: Math.round(activitiesTotal),
      transportationTotal: Math.round(transportationTotal),
      otherTotal: Math.round(otherTotal),
      totalCost: Math.round(totalCost),
      costPerPerson,
      remainingBudget: Math.round(remainingBudget),
      budgetStatus,
      currency: 'INR'
    });
  } catch (e) { next(e); }
});

router.post('/generate', async (req, res, next) => {
  try {
    const { destination, startDate, endDate, travelers, budget,
            preferences = [], save = true } = req.body || {};

    if (!destination) throw ApiError.badRequest('destination is required');

    const plan = generateItinerary({ destination, startDate, endDate, travelers, budget, preferences });

    let savedTrip = null;
    if (save) {
      savedTrip = await Trip.create({
        userId: req.user.id, destination,
        startDate: startDate || '', endDate: endDate || '',
        travelers: travelers || 1, budget: budget || 0,
        status: 'planning',
        notes: JSON.stringify(plan.itinerary),
        transport: 'Flight', accom: 'Standard', image: ''
      });
    }

    res.json({ plan, trip: savedTrip });
  } catch (e) { next(e); }
});

router.get('/', async (req, res, next) => {
  try {
    const trips = await Trip.find({ userId: req.user.id }).sort({ startDate: -1 });
    res.json({ trips });
  } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  try {
    const { destination, from, startDate, endDate, travelers, budget,
            status, transport, accom, accommodation, image, notes, clientId } = req.body || {};

    if (!destination) throw ApiError.badRequest('destination is required');

    if (clientId) {
      const existing = await Trip.findOne({ userId: req.user.id, clientId });
      if (existing) {
        Object.assign(existing, req.body);
        await existing.save();
        return res.json({ trip: existing });
      }
    }

    const trip = await Trip.create({
      userId: req.user.id, clientId, destination, from, startDate, endDate,
      travelers: travelers || 1, budget: budget || 0,
      status: status || 'planning',
      transport,
      accom: accom || accommodation || '',
      image, notes
    });

    res.status(201).json({ trip });
  } catch (e) { next(e); }
});

/* ── NEW: budget PATCH (must come before /:id routes) ── */
router.patch('/:id/budget', async (req, res, next) => {
  try {
    const amount = Number(req.body?.budget ?? req.body?.amount);
    if (!Number.isFinite(amount) || amount < 0) {
      throw ApiError.badRequest('Valid budget amount required');
    }

    const trip = await Trip.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: { budget: amount } },
      { new: true }
    );

    if (!trip) throw ApiError.notFound('Trip not found');
    res.json({ trip });
  } catch (e) { next(e); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, userId: req.user.id });
    if (!trip) throw ApiError.notFound('Trip not found');

    const expenses = await Expense.find({
      userId: req.user.id,
      tripId: trip._id.toString()
    });
    const spent = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);

    res.json({
      trip, expenses,
      stats: {
        spent,
        remaining: Math.max(0, (trip.budget || 0) - spent),
        usagePercent: trip.budget > 0 ? Math.round((spent / trip.budget) * 100) : 0
      }
    });
  } catch (e) { next(e); }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const trip = await Trip.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      req.body,
      { new: true }
    );
    if (!trip) throw ApiError.notFound();
    res.json({ trip });
  } catch (e) { next(e); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const trip = await Trip.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id
    });
    if (!trip) throw ApiError.notFound();
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;