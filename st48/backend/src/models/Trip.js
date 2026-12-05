import mongoose from 'mongoose';

const TripSchema = new mongoose.Schema({
  userId:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  clientId:    { type: String, index: true },
  destination: { type: String, default: '' },
  from:        { type: String, default: '' },
  startDate:   { type: String, default: '' },
  endDate:     { type: String, default: '' },
  travelers:   { type: Number, default: 1 },
  budget:      { type: Number, default: 0 },
  spent:       { type: Number, default: 0 },
  status:      { type: String, default: 'planning' },
  transport:   { type: String, default: '' },
  accom:       { type: String, default: '' },
  image:       { type: String, default: '' },
  notes:       { type: String, default: '' }
}, { timestamps: true, strict: false });

/* ── Static helper: recompute Trip.spent from all its Expenses ── */
TripSchema.statics.recalcSpent = async function (tripId, userId = null) {
  if (!tripId) return 0;

  try {
    const Expense = mongoose.model('Expense');

    const expenseMatch = {
      tripId: String(tripId)
    };

    if (userId) {
      expenseMatch.userId = userId;
    }

    const result = await Expense.aggregate([
      { $match: expenseMatch },
      {
        $group: {
          _id: null,
          total: { $sum: { $ifNull: ['$amount', 0] } }
        }
      }
    ]);

    const spent = Number(result[0]?.total || 0);

    const tripFilter = {};

    if (mongoose.Types.ObjectId.isValid(tripId)) {
      tripFilter._id = tripId;
    } else {
      tripFilter.clientId = String(tripId);
    }

    if (userId) {
      tripFilter.userId = userId;
    }

    await this.updateOne(
      tripFilter,
      { $set: { spent } }
    );

    return spent;
  } catch (e) {
    console.warn('[Trip] recalcSpent failed:', e.message);
    return 0;
  }
};

/* ── Cascade delete children when Trip is deleted ── */
TripSchema.post('findOneAndDelete', async function (doc) {
  if (!doc) return;
  const tripId = doc._id.toString();
  try {
    await Promise.all([
      mongoose.model('Expense').deleteMany({ tripId }),
      mongoose.model('Itinerary').deleteMany({ tripId }),
      mongoose.model('Booking').deleteMany({ tripId }),
      mongoose.model('Packing').deleteMany({ tripId }),
      mongoose.model('GroupSplit').deleteMany({ tripId })
    ]);
    console.log(`[Trip] Cascade-deleted children of ${tripId}`);
  } catch (e) {
    console.warn('[Trip] Cascade delete failed:', e.message);
  }
});

export default mongoose.model('Trip', TripSchema);