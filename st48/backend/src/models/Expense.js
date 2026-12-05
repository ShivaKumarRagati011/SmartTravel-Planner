import mongoose from 'mongoose';

const ExpenseSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  clientId: {
    type: String,
    index: true
  },

  tripId: {
    type: String,
    default: ''
  },

  // Links this expense to a booking
  bookingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking',
    default: null,
    index: true
  },

  title: {
    type: String,
    default: ''
  },

  amount: {
    type: Number,
    default: 0
  },

  category: {
    type: String,
    default: 'Other'
  },

  date: {
    type: String,
    default: ''
  },

  notes: {
    type: String,
    default: ''
  }

}, {
  timestamps: true,
  strict: false
});

export default mongoose.model('Expense', ExpenseSchema);