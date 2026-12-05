import mongoose from 'mongoose';

const NoteSchema = new mongoose.Schema({
  userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  clientId: { type: String, index: true },
  title:    { type: String, default: '' },
  type:     { type: String, default: 'text' },
  color:    { type: String, default: 'yellow' },
  tags:     { type: [String], default: [] },
  content:  { type: String, default: '' },
  items:    { type: Array, default: [] },
  pinned:   { type: Boolean, default: false },
  starred:  { type: Boolean, default: false },
  date:     { type: String, default: '' }
}, { timestamps: true, strict: false });

export default mongoose.model('Note', NoteSchema);
