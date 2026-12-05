import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { createRequire } from 'module';
import connectDB from '../config/database.js';

import User from '../models/User.js';
import Trip from '../models/Trip.js';
import Expense from '../models/Expense.js';
import Booking from '../models/Booking.js';
import Packing from '../models/Packing.js';
import Destination from '../models/Destination.js';

const require = createRequire(import.meta.url);
const destinationSeed = require('../data/destinations.json');

async function seed() {
  await connectDB();

  /* ──────── Seed Destinations (independent of demo user) ──────── */
  try {
    const existingDests = await Destination.countDocuments();
    if (existingDests === 0) {
      await Destination.insertMany(destinationSeed);
      console.log(`✓ Seeded ${destinationSeed.length} destinations`);
    } else {
      console.log(`✓ Destinations already present (${existingDests})`);
    }
  } catch (e) {
    console.warn('Destination seed failed:', e.message);
  }

  /* ──────── Seed Demo User + their data ──────── */
  const demoEmail = 'demo@smarttravel.app';
  const existing = await User.findOne({ email: demoEmail });

  if (existing) {
    await Promise.all([
      Trip.deleteMany({ userId: existing._id }),
      Expense.deleteMany({ userId: existing._id }),
      Booking.deleteMany({ userId: existing._id }),
      Packing.deleteMany({ userId: existing._id })
    ]);
    await User.deleteOne({ _id: existing._id });
  }

  const password = await bcrypt.hash('demo123', 10);
  const user = await User.create({
    name: 'Demo Traveler',
    email: demoEmail,
    password,
    city: 'Mumbai',
    preference: 'beach'
  });

  const today = new Date();
  const addDays = (n) => new Date(today.getTime() + n * 86400000).toISOString().split('T')[0];

  const trips = await Trip.insertMany([
    { userId: user._id, destination: 'Goa',    from: 'Mumbai',    startDate: addDays(12),  endDate: addDays(16),  travelers: 2, budget: 35000, status: 'upcoming',  transport: 'Flight', image: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800&q=80' },
    { userId: user._id, destination: 'Manali', from: 'Delhi',     startDate: addDays(45),  endDate: addDays(51),  travelers: 3, budget: 45000, status: 'planning',  transport: 'Flight', image: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=800&q=80' },
    { userId: user._id, destination: 'Kerala', from: 'Bangalore', startDate: addDays(-60), endDate: addDays(-54), travelers: 2, budget: 38000, status: 'completed', transport: 'Train',  image: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=800&q=80' }
  ]);

  await Expense.insertMany([
    { userId: user._id, tripId: trips[0]._id.toString(), title: 'Beach resort',    amount: 8500,  category: 'Hotel',     date: addDays(-1) },
    { userId: user._id, tripId: trips[0]._id.toString(), title: 'Flight tickets',  amount: 12000, category: 'Flights',   date: addDays(-3) },
    { userId: user._id, tripId: trips[0]._id.toString(), title: 'Seafood dinner',  amount: 1850,  category: 'Food',      date: addDays(-1) },
    { userId: user._id, tripId: trips[0]._id.toString(), title: 'Scooter rental',  amount: 1200,  category: 'Transport', date: addDays(-2) },
    { userId: user._id, tripId: trips[1]._id.toString(), title: 'Mountain lodge',  amount: 9600,  category: 'Hotel',     date: addDays(-5) }
  ]);

  await Booking.insertMany([
    { userId: user._id, tripId: trips[0]._id.toString(), type: 'Flight', bookingType: 'Flight', destination: 'Mumbai → Goa',    amount: 5400,  price: 5400,  status: 'confirmed', icon: 'fa-plane', date: addDays(12) },
    { userId: user._id, tripId: trips[0]._id.toString(), type: 'Hotel',  bookingType: 'Hotel',  destination: 'Taj Exotica, Goa', amount: 25500, price: 25500, status: 'confirmed', icon: 'fa-hotel', date: addDays(12) },
    { userId: user._id, tripId: trips[0]._id.toString(), type: 'Cab',    bookingType: 'Cab',    destination: 'Airport → Hotel',  amount: 900,   price: 900,   status: 'pending',   icon: 'fa-taxi',  date: addDays(12) }
  ]);

  await Packing.insertMany([
    { userId: user._id, name: 'Passport',   checked: true,  category: 'Documents' },
    { userId: user._id, name: 'Charger',    checked: false, category: 'Electronics' },
    { userId: user._id, name: 'T-shirts',   checked: false, category: 'Clothes' },
    { userId: user._id, name: 'Toothbrush', checked: false, category: 'Personal' },
    { userId: user._id, name: 'Power bank', checked: true,  category: 'Electronics' }
  ]);

  /* ──────── Recalc Trip.spent for all seeded trips ──────── */
  for (const t of trips) {
    try { await Trip.recalcSpent(t._id.toString()); } catch (e) {}
  }

  console.log('');
  console.log('Seed complete!');
  console.log('  Email:    demo@smarttravel.app');
  console.log('  Password: demo123');
  console.log('');

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});