import { Router } from 'express';

import Booking from '../models/Booking.js';
import Expense from '../models/Expense.js';
import Trip from '../models/Trip.js';

import { auth } from '../middleware/auth.js';
import { ApiError } from '../utils/ApiError.js';

const router = Router();

router.use(auth);


// =====================================================
// HELPER: GET EXPENSE CATEGORY
// =====================================================

function getExpenseCategory(type = '') {

  const value = String(type).toLowerCase();

  if (value.includes('hotel')) return 'Hotel';
  if (value.includes('flight')) return 'Flights';
  if (value.includes('train')) return 'Transport';
  if (value.includes('bus')) return 'Transport';
  if (value.includes('cab')) return 'Transport';
  if (value.includes('transport')) return 'Transport';

  return 'Other';
}


// =====================================================
// GET ALL BOOKINGS
// =====================================================

router.get('/', async (req, res, next) => {

  try {

    const filter = {
      userId: req.user.id
    };

    if (req.query.tripId) {
      filter.tripId = req.query.tripId;
    }

    const bookings =
      await Booking
        .find(filter)
        .sort({ createdAt: -1 });


    const total = bookings.reduce(
      (sum, booking) =>
        sum +
        (Number(
          booking.price ??
          booking.amount ??
          0
        ) || 0),
      0
    );


    res.json({
      bookings,
      items: bookings,
      total,
      count: bookings.length
    });

  } catch (error) {

    next(error);

  }

});


// =====================================================
// CREATE BOOKING
// =====================================================

router.post('/', async (req, res, next) => {

  try {

    const {
      bookingType,
      type,
      provider,
      destination,
      from,
      bookingDate,
      startDate,
      endDate,
      travelers,
      price,
      amount,
      status,
      tripId,
      notes,
      icon,
      clientId
    } = req.body || {};


    const bType =
      bookingType ||
      type ||
      'Other';


    const bookingPrice =
      Number(
        price ??
        amount ??
        0
      ) || 0;


    const finalBookingDate =
      bookingDate ||
      new Date()
        .toISOString()
        .split('T')[0];


    // -------------------------------------------------
    // EXISTING CLIENT BOOKING
    // -------------------------------------------------

    if (clientId) {

      const existing =
        await Booking.findOne({
          userId: req.user.id,
          clientId
        });


      if (existing) {

        const oldTripId = existing.tripId;

        Object.assign(
          existing,
          req.body
        );

        existing.bookingType = bType;
        existing.price = bookingPrice;
        existing.bookingDate = finalBookingDate;

        await existing.save();


        // Update linked expense
        if (bookingPrice > 0) {

          await Expense.findOneAndUpdate(
            {
              userId: req.user.id,
              bookingId: existing._id
            },
            {
              userId: req.user.id,
              bookingId: existing._id,
              tripId: existing.tripId || '',
              title:
                `${bType} - ${destination || existing.destination || ''}`.trim(),
              amount: bookingPrice,
              category: getExpenseCategory(bType),
              date:
                existing.startDate ||
                existing.bookingDate ||
                finalBookingDate,
              notes:
                'Added automatically from booking'
            },
            {
              upsert: true,
              new: true,
              setDefaultsOnInsert: true
            }
          );

        } else {

          await Expense.deleteMany({
            userId: req.user.id,
            bookingId: existing._id
          });

        }


        // Recalculate current trip
        if (existing.tripId) {
          await Trip.recalcSpent(
            existing.tripId,
            req.user.id
          );
        }

        // If booking moved to another trip,
        // recalculate the old trip as well.
        if (
          oldTripId &&
          String(oldTripId) !== String(existing.tripId || '')
        ) {
          await Trip.recalcSpent(
            oldTripId,
            req.user.id
          );
        }


        return res.json({
          booking: existing
        });

      }

    }


    // -------------------------------------------------
    // CREATE BOOKING
    // -------------------------------------------------

    const booking =
      await Booking.create({

        userId: req.user.id,

        clientId,

        bookingType: bType,

        provider,

        destination,

        from,

        bookingDate:
          finalBookingDate,

        startDate,

        endDate,

        travelers:
          Number(travelers) || 1,

        price: bookingPrice,

        status:
          status || 'confirmed',

        tripId:
          tripId || '',

        notes,

        icon:
          icon || 'fa-ticket-alt'

      });


    // -------------------------------------------------
    // CREATE LINKED EXPENSE
    // -------------------------------------------------

    if (bookingPrice > 0) {

      await Expense.create({

        userId: req.user.id,

        bookingId:
          booking._id,

        tripId:
          booking.tripId || '',

        title:
          `${bType} - ${destination || ''}`.trim(),

        amount:
          bookingPrice,

        category:
          getExpenseCategory(bType),

        date:
          booking.startDate ||
          booking.bookingDate ||
          finalBookingDate,

        notes:
          'Added automatically from booking'

      });

    }


    // -------------------------------------------------
    // RECALCULATE TRIP SPENT
    // -------------------------------------------------

    if (booking.tripId) {

      await Trip.recalcSpent(
        booking.tripId,
        req.user.id
      );

    }


    res.status(201).json({
      booking
    });

  } catch (error) {

    next(error);

  }

});


// =====================================================
// UPDATE BOOKING
// =====================================================

router.patch('/:id', async (req, res, next) => {

  try {

    const booking =
      await Booking.findOne({
        _id: req.params.id,
        userId: req.user.id
      });


    if (!booking) {
      throw ApiError.notFound();
    }


    const oldTripId = booking.tripId;


    Object.assign(
      booking,
      req.body
    );


    // Normalize price
    if (
      req.body.price !== undefined ||
      req.body.amount !== undefined
    ) {

      booking.price =
        Number(
          req.body.price ??
          req.body.amount ??
          0
        ) || 0;

    }


    if (
      req.body.bookingType ||
      req.body.type
    ) {

      booking.bookingType =
        req.body.bookingType ||
        req.body.type;

    }


    await booking.save();


    // -------------------------------------------------
    // UPDATE LINKED EXPENSE
    // -------------------------------------------------

    const bookingPrice =
      Number(
        booking.price ??
        booking.amount ??
        0
      ) || 0;


    if (bookingPrice > 0) {

      await Expense.findOneAndUpdate(

        {
          userId: req.user.id,
          bookingId: booking._id
        },

        {
          userId: req.user.id,

          bookingId:
            booking._id,

          tripId:
            booking.tripId || '',

          title:
            `${booking.bookingType || 'Booking'} - ${booking.destination || ''}`.trim(),

          amount:
            bookingPrice,

          category:
            getExpenseCategory(
              booking.bookingType
            ),

          date:
            booking.startDate ||
            booking.bookingDate ||
            new Date()
              .toISOString()
              .split('T')[0],

          notes:
            'Added automatically from booking'

        },

        {
          upsert: true,
          new: true,
          setDefaultsOnInsert: true
        }

      );

    } else {

      // If booking price becomes 0,
      // remove its expense.

      await Expense.deleteMany({
        userId: req.user.id,
        bookingId: booking._id
      });

    }


    // -------------------------------------------------
    // RECALCULATE CURRENT TRIP
    // -------------------------------------------------

    if (booking.tripId) {

      await Trip.recalcSpent(
        booking.tripId,
        req.user.id
      );

    }


    // -------------------------------------------------
    // RECALCULATE OLD TRIP
    // IF BOOKING MOVED TO ANOTHER TRIP
    // -------------------------------------------------

    if (
      oldTripId &&
      String(oldTripId) !== String(booking.tripId || '')
    ) {

      await Trip.recalcSpent(
        oldTripId,
        req.user.id
      );

    }


    res.json({
      booking
    });

  } catch (error) {

    next(error);

  }

});


// =====================================================
// DELETE BOOKING
// =====================================================

router.delete('/:id', async (req, res, next) => {

  try {

    const booking =
      await Booking.findOne({
        _id: req.params.id,
        userId: req.user.id
      });


    if (!booking) {
      throw ApiError.notFound();
    }


    const tripId = booking.tripId;


    // -------------------------------------------------
    // DELETE LINKED EXPENSE
    // -------------------------------------------------

    await Expense.deleteMany({
      userId: req.user.id,
      bookingId: booking._id
    });


    // -------------------------------------------------
    // DELETE BOOKING
    // -------------------------------------------------

    await Booking.deleteOne({
      _id: booking._id,
      userId: req.user.id
    });


    // -------------------------------------------------
    // RECALCULATE TRIP SPENT
    // -------------------------------------------------

    if (tripId) {

      await Trip.recalcSpent(
        tripId,
        req.user.id
      );

    }


    res.json({
      ok: true
    });

  } catch (error) {

    next(error);

  }

});


export default router;