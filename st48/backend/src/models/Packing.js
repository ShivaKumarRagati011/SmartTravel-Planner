import mongoose from 'mongoose';

const PackingSchema = new mongoose.Schema({
  userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  clientId: { type: String, index: true },
  name:     { type: String, default: '' },
  checked:  { type: Boolean, default: false },
  category: { type: String, default: 'Other' }
}, { timestamps: true, strict: false });

export default mongoose.model('Packing', PackingSchema);
