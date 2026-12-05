import mongoose from 'mongoose';

export default async function connectDB() {
  try {
    const uri =
      process.env.MONGODB_URI ||
      'mongodb://localhost:27017/smarttravel';

    await mongoose.connect(uri);

    console.log('MongoDB connected');
  } catch (err) {
    console.error('MongoDB error:', err.message);
    throw err;
  }
}