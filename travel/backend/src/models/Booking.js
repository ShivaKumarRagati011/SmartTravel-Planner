import mongoose from 'mongoose';

const BookingSchema = new mongoose.Schema({
  userId:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tripId:      { type: String, default: '' },
  clientId:    { type: String, index: true },

  /* Support both naming conventions */
  bookingType: { type: String, default: 'Other' },   // canonical
  type:        { type: String, default: '' },        // frontend alias

  provider:    { type: String, default: '' },
  operator:    { type: String, default: '' },        // frontend alias

  destination: { type: String, default: '' },
  from:        { type: String, default: '' },
  bookingDate: { type: String, default: '' },
  date:        { type: String, default: '' },        // frontend alias
  startDate:   { type: String, default: '' },
  endDate:     { type: String, default: '' },
  time:        { type: String, default: '' },

  travelers:   { type: Number, default: 1 },
  passengers:  { type: Number, default: 1 },

  price:       { type: Number, default: 0 },         // canonical
  amount:      { type: Number, default: 0 },         // frontend alias

  status:      { type: String, default: 'confirmed' },
  notes:       { type: String, default: '' },
  code:        { type: String, default: '' },
  icon:        { type: String, default: 'fa-ticket-alt' }
}, { timestamps: true, strict: false });

export default mongoose.model('Booking', BookingSchema);