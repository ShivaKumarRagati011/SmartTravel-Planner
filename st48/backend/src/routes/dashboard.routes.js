import { Router } from 'express';
import Trip from '../models/Trip.js';
import Expense from '../models/Expense.js';
import Booking from '../models/Booking.js';
import Packing from '../models/Packing.js';
import { auth } from '../middleware/auth.js';

const router = Router();
router.use(auth);

router.get('/summary', async (req, res, next) => {
  try {
    const userId = req.user.id;

    const [trips, expenses, bookings, packing] = await Promise.all([
      Trip.find({ userId }),
      Expense.find({ userId }),
      Booking.find({ userId }),
      Packing.find({ userId })
    ]);

    const totalBudget = trips.reduce((s, t) => s + (Number(t.budget) || 0), 0);
    const totalSpent  = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const remaining   = Math.max(0, totalBudget - totalSpent);

    const upcoming = trips
      .filter(t => t.status === 'upcoming' || t.status === 'planning')
      .sort((a, b) => new Date(a.startDate || 0) - new Date(b.startDate || 0))[0] || null;

    const now = Date.now();
    const spendByDay = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now - i * 86400000).toISOString().split('T')[0];
      spendByDay[d] = 0;
    }
    expenses.forEach(e => {
      const d = (e.date || '').split('T')[0];
      if (d in spendByDay) spendByDay[d] += Number(e.amount) || 0;
    });

    const byCategory = {};
    expenses.forEach(e => {
      const c = e.category || 'Other';
      byCategory[c] = (byCategory[c] || 0) + (Number(e.amount) || 0);
    });

    const packedCount = packing.filter(p => p.checked).length;
    const packingProgress = packing.length > 0
      ? Math.round((packedCount / packing.length) * 100) : 0;

    res.json({
      kpis: {
        trips: trips.length,
        completedTrips: trips.filter(t => t.status === 'completed').length,
        destinations: new Set(trips.map(t => t.destination).filter(Boolean)).size,
        totalBudget,
        totalSpent,
        remaining,
        usagePercent: totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0
      },
      upcomingTrip: upcoming,
      spendLast7Days: spendByDay,
      spendByCategory: byCategory,
      bookings: bookings.slice(0, 5),
      packing: { total: packing.length, packed: packedCount, progress: packingProgress }
    });
  } catch (e) { next(e); }
});

export default router;
