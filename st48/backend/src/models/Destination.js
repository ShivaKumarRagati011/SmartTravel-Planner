import mongoose from 'mongoose';

const DestinationSchema = new mongoose.Schema({
  _id:         { type: String },
  name:        { type: String, required: true, index: true },
  location:    { type: String, default: 'India' },
  category:    { type: String, default: 'nature' },
  image:       { type: String, default: '' },
  description: { type: String, default: '' },
  price:       { type: Number, default: 0 },
  days:        { type: Number, default: 4 },
  rating:      { type: Number, default: 4.5 },
  bestTime:    { type: String, default: 'Oct–Mar' },
  temp:        { type: String, default: '25°C' },
  tag:         { type: String, default: '' },
  active:      { type: Boolean, default: true }
}, { timestamps: true, _id: false });

export default mongoose.model('Destination', DestinationSchema);