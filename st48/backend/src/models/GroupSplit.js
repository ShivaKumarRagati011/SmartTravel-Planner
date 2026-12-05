import mongoose from 'mongoose';

const GroupSplitSchema = new mongoose.Schema({
  userId:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  clientId:    { type: String, index: true },
  tripId:      { type: String, default: '' },
  members:     { type: [String], default: [] },
  expenses:    { type: Array, default: [] },
  settlements: { type: Array, default: [] }
}, { timestamps: true, strict: false });

export default mongoose.model('GroupSplit', GroupSplitSchema);
