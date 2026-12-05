import mongoose from 'mongoose';

const ItinerarySchema = new mongoose.Schema({
  userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  clientId: { type: String, index: true },
  tripId:   { type: String, default: '' },
  title:    { type: String, default: '' },
  date:     { type: String, default: '' },
  time:     { type: String, default: '' },
  location: { type: String, default: '' },
  category: { type: String, default: 'Other' },
  notes:    { type: String, default: '' },
  done:     { type: Boolean, default: false }
}, { timestamps: true, strict: false });

export default mongoose.model('Itinerary', ItinerarySchema);
