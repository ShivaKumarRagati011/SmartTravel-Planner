import mongoose from 'mongoose';

const FavouriteSchema = new mongoose.Schema({
  userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  clientId: { type: String, index: true },
  name:     { type: String, default: '' },
  location: { type: String, default: '' },
  image:    { type: String, default: '' },
  price:    { type: Number, default: 0 },
  rating:   { type: Number, default: 0 },
  tag:      { type: String, default: '' },
  type:     { type: String, default: 'destinations' }
}, { timestamps: true, strict: false });

export default mongoose.model('Favourite', FavouriteSchema);
