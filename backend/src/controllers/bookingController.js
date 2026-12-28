const { Op, Transaction } = require('sequelize');
const { sequelize, Booking, Listing, User, Review } = require('../models');
const AppError = require('../utils/AppError');
const { calculateNights, buildOverlapWhere } = require('../utils/bookingUtils');

async function getBookings(req, res) {
  const { scope = 'guest', status } = req.query;

  const where = {};
  if (status) {
    where.status = status;
  }

  const listingInclude = {
    model: Listing,
    as: 'listing',
    attributes: ['id', 'title', 'city', 'country', 'pricePerNight', 'images', 'hostId'],
  };

  if (scope === 'host') {
    listingInclude.where = { hostId: req.user.id };
    listingInclude.required = true;
  } else {
    where.guestId = req.user.id;
  }

  const bookings = await Booking.findAll({
    where,
    include: [
      listingInclude,
      {
        model: User,
        as: 'guest',
        attributes: ['id', 'name', 'email', 'avatarUrl'],
      },
      {
        model: Review,
        as: 'review',
        attributes: ['id', 'rating', 'comment', 'createdAt'],
      },
    ],
    order: [['checkIn', 'DESC'], ['createdAt', 'DESC']],
  });

  res.status(200).json({
    status: 'success',
    data: { bookings },
  });
}

async function getListingAvailability(req, res) {
  const listing = await Listing.findByPk(req.params.listingId, {
    attributes: ['id', 'maxGuests', 'pricePerNight', 'isActive'],
  });
  if (!listing) {
    throw new AppError('Listing not found', 404);
  }

  const bookedRanges = await Booking.findAll({
    attributes: ['id', 'checkIn', 'checkOut', 'status'],
    where: {
      listingId: listing.id,
      status: { [Op.in]: ['pending', 'confirmed'] },
    },
    order: [['checkIn', 'ASC']],
  });

  res.status(200).json({
    status: 'success',
    data: {
      listingId: listing.id,
      bookedRanges,
    },
  });
}

async function getBookingById(req, res) {
  const booking = await Booking.findByPk(req.params.id, {
    include: [
      { model: Listing, as: 'listing' },
      { model: User, as: 'guest', attributes: ['id', 'name', 'email', 'avatarUrl'] },
      { model: Review, as: 'review' },
    ],
  });

  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  const isGuest = booking.guestId === req.user.id;
  const isHost = booking.listing && booking.listing.hostId === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isGuest && !isHost && !isAdmin) {
    throw new AppError('Forbidden: you do not have access to this booking', 403);
  }

  res.status(200).json({
    status: 'success',
    data: { booking },
  });
}

async function createBooking(req, res) {
  const { listingId, checkIn, checkOut, guestsCount } = req.body;

  if (!listingId || !checkIn || !checkOut || !guestsCount) {
    throw new AppError('listingId, checkIn, checkOut, and guestsCount are required', 400);
  }

  const nights = calculateNights(String(checkIn), String(checkOut));
  const todayStr = new Date().toISOString().slice(0, 10);
  if (String(checkIn) < todayStr) {
    throw new AppError('checkIn date cannot be in the past', 400);
  }

  const parsedGuests = Number(guestsCount);
  if (!Number.isInteger(parsedGuests) || parsedGuests < 1) {
    throw new AppError('guestsCount must be a positive integer', 400);
  }

  const txOptions =
    sequelize.getDialect() === 'sqlite'
      ? { type: Transaction.TYPES.IMMEDIATE }
      : { isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED };

  const createdBooking = await sequelize.transaction(txOptions, async (transaction) => {
    const listing = await Listing.findByPk(listingId, {
      transaction,
      ...(sequelize.getDialect() === 'postgres' ? { lock: transaction.LOCK.UPDATE } : {}),
    });

    if (!listing || !listing.isActive) {
      throw new AppError('Listing not found or unavailable', 404);
    }

    if (listing.hostId === req.user.id) {
      throw new AppError('Hosts cannot book their own listing', 400);
    }

    if (parsedGuests > listing.maxGuests) {
      throw new AppError(`This listing accommodates at most ${listing.maxGuests} guests`, 400);
    }

    const conflict = await Booking.findOne({
      where: buildOverlapWhere(listing.id, String(checkIn), String(checkOut)),
      transaction,
    });

    if (conflict) {
      throw new AppError(
        'Selected dates overlap with an existing booking. Please choose different dates.',
        409
      );
    }

    const totalPrice = Number((nights * Number(listing.pricePerNight)).toFixed(2));

    return Booking.create(
      {
        listingId: listing.id,
        guestId: req.user.id,
        checkIn: String(checkIn),
        checkOut: String(checkOut),
        guestsCount: parsedGuests,
        nights,
        totalPrice,
        status: 'confirmed',
      },
      { transaction }
    );
  });

  const booking = await Booking.findByPk(createdBooking.id, {
    include: [
      { model: Listing, as: 'listing', attributes: ['id', 'title', 'city', 'country', 'pricePerNight', 'images'] },
    ],
  });

  res.status(201).json({
    status: 'success',
    data: { booking },
  });
}

async function updateBookingStatus(req, res) {
  const { status } = req.body;
  if (!Booking.STATUSES.includes(status)) {
    throw new AppError(`status must be one of: ${Booking.STATUSES.join(', ')}`, 400);
  }

  const booking = await Booking.findByPk(req.params.id, {
    include: [{ model: Listing, as: 'listing' }],
  });

  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  const isGuest = booking.guestId === req.user.id;
  const isHost = booking.listing && booking.listing.hostId === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isGuest && !isHost && !isAdmin) {
    throw new AppError('Forbidden: you do not have permission to modify this booking', 403);
  }

  if (isGuest && !isHost && !isAdmin && status !== 'cancelled') {
    throw new AppError('Guests can only cancel their own bookings', 403);
  }

  if (booking.status === 'cancelled' && status !== 'cancelled') {
    throw new AppError('Cancelled bookings cannot be reactivated', 400);
  }

  booking.status = status;
  await booking.save();

  res.status(200).json({
    status: 'success',
    data: { booking },
  });
}

async function deleteBooking(req, res) {
  const booking = await Booking.findByPk(req.params.id, {
    include: [{ model: Listing, as: 'listing' }],
  });

  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  const isGuest = booking.guestId === req.user.id;
  const isHost = booking.listing && booking.listing.hostId === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isGuest && !isHost && !isAdmin) {
    throw new AppError('Forbidden: you do not have permission to delete this booking', 403);
  }

  await booking.destroy();

  res.status(200).json({
    status: 'success',
    message: 'Booking deleted successfully',
  });
}

module.exports = {
  getBookings,
  getListingAvailability,
  getBookingById,
  createBooking,
  updateBookingStatus,
  deleteBooking,
};
