import mongoose from 'mongoose';

const GallerySchema = new mongoose.Schema({
  userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  clientId: { type: String, index: true },
  url:      { type: String, default: '' },
  caption:  { type: String, default: '' },
  location: { type: String, default: '' },
  date:     { type: String, default: '' },
  fav:      { type: Boolean, default: false }
}, { timestamps: true, strict: false });

export default mongoose.model('Gallery', GallerySchema);
