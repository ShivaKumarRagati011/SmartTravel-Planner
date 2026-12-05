import mongoose from 'mongoose';

const SettingsSchema = new mongoose.Schema({
  currency:     { type: String, default: 'INR' },
  language:     { type: String, default: 'en' },
  theme:        { type: String, enum: ['light', 'dark', 'system'], default: 'system' },
  reduceMotion: { type: Boolean, default: false },
  notifTrips:   { type: Boolean, default: true },
  notifBudget:  { type: Boolean, default: true },
  notifDigest:  { type: Boolean, default: true }
}, { _id: false });

const UserSchema = new mongoose.Schema({
  name:       { type: String, required: true, trim: true },
  email:      { type: String, required: true, unique: true, lowercase: true, index: true },
  password:   { type: String, required: true },
  phone:      { type: String, default: '' },
  city:       { type: String, default: '' },
  preference: { type: String, default: '' },
  settings:   { type: SettingsSchema, default: () => ({}) },
  refreshTokens: [{ type: String }]
}, { timestamps: true });

UserSchema.methods.toJSON = function () {
  const o = this.toObject();
  delete o.password;
  delete o.refreshTokens;
  return o;
};

export default mongoose.model('User', UserSchema);
