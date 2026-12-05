import { Router } from 'express';
import mongoose from 'mongoose';
import { auth } from '../middleware/auth.js';
import Expense from '../models/Expense.js';
import Trip from '../models/Trip.js';

const router = Router();

router.use(auth);


// =====================================================
// GET ALL EXPENSES
// =====================================================
router.get('/', async (req, res, next) => {
  try {
    const expenses = await Expense.find({
      userId: req.user.id
    }).sort({ createdAt: -1 });

    res.json({
      items: expenses
    });
  } catch (e) {
    next(e);
  }
});


// =====================================================
// CREATE EXPENSE
// =====================================================
router.post('/', async (req, res, next) => {
  try {
    const payload = {
      ...req.body,
      userId: req.user.id
    };

    const expense = await Expense.create(payload);

    // Update Trip.spent
    if (payload.tripId) {
      const total = await Expense.aggregate([
        {
          $match: {
            userId: new mongoose.Types.ObjectId(req.user.id),
            tripId: payload.tripId
          }
        },
        {
          $group: {
            _id: null,
            total: {
              $sum: '$amount'
            }
          }
        }
      ]);

      const spent = total[0]?.total || 0;

      await Trip.findOneAndUpdate(
        {
          _id: payload.tripId,
          userId: req.user.id
        },
        {
          spent
        }
      );
    }

    res.status(201).json({
      item: expense
    });
  } catch (e) {
    next(e);
  }
});


// =====================================================
// UPDATE EXPENSE
// =====================================================
router.put('/:id', async (req, res, next) => {
  try {
    const oldExpense = await Expense.findOne({
      _id: req.params.id,
      userId: req.user.id
    });

    if (!oldExpense) {
      return res.status(404).json({
        message: 'Expense not found'
      });
    }

    const oldTripId = oldExpense.tripId;

    const expense = await Expense.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user.id
      },
      {
        $set: req.body
      },
      {
        new: true
      }
    );

    // ==========================================
    // Recalculate OLD trip
    // ==========================================
    if (oldTripId && oldTripId !== expense.tripId) {
      const oldTotal = await Expense.aggregate([
        {
          $match: {
            userId: new mongoose.Types.ObjectId(req.user.id),
            tripId: oldTripId
          }
        },
        {
          $group: {
            _id: null,
            total: {
              $sum: '$amount'
            }
          }
        }
      ]);

      await Trip.findOneAndUpdate(
        {
          _id: oldTripId,
          userId: req.user.id
        },
        {
          spent: oldTotal[0]?.total || 0
        }
      );
    }

    // ==========================================
    // Recalculate NEW trip
    // ==========================================
    if (expense.tripId) {
      const newTotal = await Expense.aggregate([
        {
          $match: {
            userId: new mongoose.Types.ObjectId(req.user.id),
            tripId: expense.tripId
          }
        },
        {
          $group: {
            _id: null,
            total: {
              $sum: '$amount'
            }
          }
        }
      ]);

      const spent = newTotal[0]?.total || 0;

      await Trip.findOneAndUpdate(
        {
          _id: expense.tripId,
          userId: req.user.id
        },
        {
          spent
        }
      );
    }

    res.json({
      item: expense
    });
  } catch (e) {
    next(e);
  }
});


// =====================================================
// DELETE EXPENSE
// =====================================================
router.delete('/:id', async (req, res, next) => {
  try {
    const expense = await Expense.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id
    });

    if (!expense) {
      return res.status(404).json({
        message: 'Expense not found'
      });
    }

    // Recalculate Trip.spent after deletion
    if (expense.tripId) {
      const total = await Expense.aggregate([
        {
          $match: {
            userId: new mongoose.Types.ObjectId(req.user.id),
            tripId: expense.tripId
          }
        },
        {
          $group: {
            _id: null,
            total: {
              $sum: '$amount'
            }
          }
        }
      ]);

      const spent = total[0]?.total || 0;

      await Trip.findOneAndUpdate(
        {
          _id: expense.tripId,
          userId: req.user.id
        },
        {
          spent
        }
      );
    }

    res.json({
      message: 'Expense deleted successfully',
      item: expense
    });
  } catch (e) {
    next(e);
  }
});


export default router;