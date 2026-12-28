const { Op } = require('sequelize');
const { sequelize, Listing, User, Booking, Review } = require('../models');
const AppError = require('../utils/AppError');
const { calculateNights, buildOverlapWhere } = require('../utils/bookingUtils');

const EDITABLE_LISTING_FIELDS = [
  'title',
  'description',
  'propertyType',
  'address',
  'city',
  'country',
  'latitude',
  'longitude',
  'pricePerNight',
  'maxGuests',
  'bedrooms',
  'bathrooms',
  'amenities',
  'images',
  'isActive',
];

function pickListingFields(body) {
  const payload = {};
  for (const field of EDITABLE_LISTING_FIELDS) {
    if (body[field] !== undefined) {
      payload[field] = body[field];
    }
  }
  return payload;
}

function assertListingOwnership(listing, user) {
  if (listing.hostId !== user.id && user.role !== 'admin') {
    throw new AppError('Forbidden: you do not own this listing', 403);
  }
}

async function getListings(req, res) {
  const {
    search,
    q,
    city,
    propertyType,
    minPrice,
    maxPrice,
    guests,
    checkIn,
    checkOut,
    sort = 'newest',
    page = '1',
    limit = '12',
  } = req.query;

  const where = { isActive: true };
  const queryText = (search || q || '').trim();
  const likeOp = sequelize.getDialect() === 'postgres' ? Op.iLike : Op.like;

  if (queryText) {
    where[Op.or] = [
      { title: { [likeOp]: `%${queryText}%` } },
      { city: { [likeOp]: `%${queryText}%` } },
      { country: { [likeOp]: `%${queryText}%` } },
      { address: { [likeOp]: `%${queryText}%` } },
    ];
  }

  if (city) {
    where.city = { [likeOp]: `%${String(city).trim()}%` };
  }

  if (propertyType) {
    where.propertyType = propertyType;
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    where.pricePerNight = {};
    if (minPrice !== undefined && minPrice !== '') {
      where.pricePerNight[Op.gte] = Number(minPrice);
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      where.pricePerNight[Op.lte] = Number(maxPrice);
    }
  }

  if (guests !== undefined && guests !== '') {
    where.maxGuests = { [Op.gte]: Number(guests) };
  }

  if (checkIn && checkOut) {
    calculateNights(String(checkIn), String(checkOut));
    const conflictingBookings = await Booking.findAll({
      attributes: ['listingId'],
      where: {
        status: { [Op.in]: ['pending', 'confirmed'] },
        checkIn: { [Op.lt]: String(checkOut) },
        checkOut: { [Op.gt]: String(checkIn) },
      },
      raw: true,
    });
    const unavailableIds = [...new Set(conflictingBookings.map((b) => b.listingId))];
    if (unavailableIds.length > 0) {
      where.id = { [Op.notIn]: unavailableIds };
    }
  } else if (checkIn || checkOut) {
    throw new AppError('Both checkIn and checkOut are required to filter by dates', 400);
  }

  const sortOrderMap = {
    price_asc: [['pricePerNight', 'ASC']],
    price_desc: [['pricePerNight', 'DESC']],
    rating: [['averageRating', 'DESC'], ['reviewCount', 'DESC']],
    newest: [['createdAt', 'DESC']],
  };
  const order = sortOrderMap[sort] || sortOrderMap.newest;

  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 12));
  const offset = (pageNum - 1) * limitNum;

  const { count, rows } = await Listing.findAndCountAll({
    where,
    include: [
      {
        model: User,
        as: 'host',
        attributes: ['id', 'name', 'avatarUrl'],
      },
    ],
    order,
    limit: limitNum,
    offset,
  });

  res.status(200).json({
    status: 'success',
    data: {
      listings: rows,
      pagination: {
        total: count,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(count / limitNum) || 1,
      },
    },
  });
}

async function getMyListings(req, res) {
  const listings = await Listing.findAll({
    where: { hostId: req.user.id },
    order: [['createdAt', 'DESC']],
  });

  res.status(200).json({
    status: 'success',
    data: { listings },
  });
}

async function getListingById(req, res) {
  const listing = await Listing.findByPk(req.params.id, {
    include: [
      {
        model: User,
        as: 'host',
        attributes: ['id', 'name', 'avatarUrl', 'createdAt'],
      },
      {
        model: Review,
        as: 'reviews',
        include: [
          {
            model: User,
            as: 'author',
            attributes: ['id', 'name', 'avatarUrl'],
          },
        ],
      },
      {
        model: Booking,
        as: 'bookings',
        attributes: ['id', 'checkIn', 'checkOut', 'status'],
        where: { status: { [Op.in]: ['pending', 'confirmed'] } },
        required: false,
      },
    ],
    order: [[{ model: Review, as: 'reviews' }, 'createdAt', 'DESC']],
  });

  if (!listing) {
    throw new AppError('Listing not found', 404);
  }

  res.status(200).json({
    status: 'success',
    data: { listing },
  });
}

async function createListing(req, res) {
  const payload = pickListingFields(req.body);
  const listing = await Listing.create({
    ...payload,
    hostId: req.user.id,
  });

  res.status(201).json({
    status: 'success',
    data: { listing },
  });
}

async function updateListing(req, res) {
  const listing = await Listing.findByPk(req.params.id);
  if (!listing) {
    throw new AppError('Listing not found', 404);
  }
  assertListingOwnership(listing, req.user);

  const payload = pickListingFields(req.body);
  await listing.update(payload);

  res.status(200).json({
    status: 'success',
    data: { listing },
  });
}

async function deleteListing(req, res) {
  const listing = await Listing.findByPk(req.params.id);
  if (!listing) {
    throw new AppError('Listing not found', 404);
  }
  assertListingOwnership(listing, req.user);

  await listing.destroy();

  res.status(200).json({
    status: 'success',
    message: 'Listing deleted successfully',
  });
}

module.exports = {
  getListings,
  getMyListings,
  getListingById,
  createListing,
  updateListing,
  deleteListing,
};
