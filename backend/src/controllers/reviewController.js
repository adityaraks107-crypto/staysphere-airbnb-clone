const { Op } = require('sequelize');
const { sequelize, Review, Listing, Booking, User } = require('../models');
const AppError = require('../utils/AppError');

async function recalculateListingRating(listingId, transaction) {
  const stats = await Review.findOne({
    attributes: [
      [sequelize.fn('COUNT', sequelize.col('id')), 'reviewCount'],
      [sequelize.fn('AVG', sequelize.col('rating')), 'averageRating'],
    ],
    where: { listingId },
    raw: true,
    transaction,
  });

  const reviewCount = Number(stats?.reviewCount || 0);
  const averageRating = reviewCount > 0 ? Number(Number(stats.averageRating).toFixed(2)) : 0;

  await Listing.update(
    { reviewCount, averageRating },
    { where: { id: listingId }, transaction }
  );

  return { reviewCount, averageRating };
}

async function getReviews(req, res) {
  const listingId = req.params.listingId || req.query.listingId;
  const where = listingId ? { listingId } : {};

  const reviews = await Review.findAll({
    where,
    include: [
      { model: User, as: 'author', attributes: ['id', 'name', 'avatarUrl'] },
      { model: Listing, as: 'listing', attributes: ['id', 'title', 'city'] },
    ],
    order: [['createdAt', 'DESC']],
  });

  res.status(200).json({
    status: 'success',
    data: { reviews },
  });
}

async function getReviewById(req, res) {
  const review = await Review.findByPk(req.params.id, {
    include: [
      { model: User, as: 'author', attributes: ['id', 'name', 'avatarUrl'] },
      { model: Listing, as: 'listing', attributes: ['id', 'title', 'city'] },
    ],
  });

  if (!review) {
    throw new AppError('Review not found', 404);
  }

  res.status(200).json({
    status: 'success',
    data: { review },
  });
}

async function createReview(req, res) {
  const listingId = req.params.listingId || req.body.listingId;
  const { bookingId, rating, comment } = req.body;

  if (!listingId || rating === undefined || !comment) {
    throw new AppError('listingId, rating, and comment are required', 400);
  }

  const parsedRating = Number(rating);
  if (!Number.isInteger(parsedRating) || parsedRating < 1 || parsedRating > 5) {
    throw new AppError('rating must be an integer between 1 and 5', 400);
  }

  const today = new Date().toISOString().slice(0, 10);

  const result = await sequelize.transaction(async (transaction) => {
    const listing = await Listing.findByPk(listingId, { transaction });
    if (!listing) {
      throw new AppError('Listing not found', 404);
    }

    if (listing.hostId === req.user.id) {
      throw new AppError('Hosts cannot review their own listing', 400);
    }

    const bookingWhere = {
      listingId,
      guestId: req.user.id,
      [Op.or]: [
        { status: 'completed' },
        { status: 'confirmed', checkOut: { [Op.lte]: today } },
      ],
    };
    if (bookingId) {
      bookingWhere.id = bookingId;
    }

    const eligibleBookings = await Booking.findAll({
      where: bookingWhere,
      order: [['checkOut', 'DESC']],
      transaction,
    });

    if (eligibleBookings.length === 0) {
      throw new AppError(
        'You can only review a listing after completing a stay',
        403
      );
    }

    // Pick an eligible booking that has not been reviewed yet
    let targetBooking = null;
    for (const candidate of eligibleBookings) {
      const existingReview = await Review.findOne({
        where: { bookingId: candidate.id },
        transaction,
      });
      if (!existingReview) {
        targetBooking = candidate;
        break;
      }
    }

    if (!targetBooking) {
      throw new AppError('You have already reviewed this completed stay', 409);
    }

    const review = await Review.create(
      {
        listingId,
        bookingId: targetBooking.id,
        authorId: req.user.id,
        rating: parsedRating,
        comment: String(comment).trim(),
      },
      { transaction }
    );

    const aggregation = await recalculateListingRating(listingId, transaction);
    return { review, aggregation };
  });

  const populatedReview = await Review.findByPk(result.review.id, {
    include: [{ model: User, as: 'author', attributes: ['id', 'name', 'avatarUrl'] }],
  });

  res.status(201).json({
    status: 'success',
    data: {
      review: populatedReview,
      listingRating: result.aggregation,
    },
  });
}

async function updateReview(req, res) {
  const { rating, comment } = req.body;

  const result = await sequelize.transaction(async (transaction) => {
    const review = await Review.findByPk(req.params.id, { transaction });
    if (!review) {
      throw new AppError('Review not found', 404);
    }

    if (review.authorId !== req.user.id && req.user.role !== 'admin') {
      throw new AppError('Forbidden: you can only edit your own reviews', 403);
    }

    if (rating !== undefined) {
      const parsedRating = Number(rating);
      if (!Number.isInteger(parsedRating) || parsedRating < 1 || parsedRating > 5) {
        throw new AppError('rating must be an integer between 1 and 5', 400);
      }
      review.rating = parsedRating;
    }

    if (comment !== undefined) {
      review.comment = String(comment).trim();
    }

    await review.save({ transaction });
    const aggregation = await recalculateListingRating(review.listingId, transaction);
    return { review, aggregation };
  });

  res.status(200).json({
    status: 'success',
    data: {
      review: result.review,
      listingRating: result.aggregation,
    },
  });
}

async function deleteReview(req, res) {
  const aggregation = await sequelize.transaction(async (transaction) => {
    const review = await Review.findByPk(req.params.id, { transaction });
    if (!review) {
      throw new AppError('Review not found', 404);
    }

    if (review.authorId !== req.user.id && req.user.role !== 'admin') {
      throw new AppError('Forbidden: you can only delete your own reviews', 403);
    }

    const { listingId } = review;
    await review.destroy({ transaction });
    return recalculateListingRating(listingId, transaction);
  });

  res.status(200).json({
    status: 'success',
    message: 'Review deleted successfully',
    data: { listingRating: aggregation },
  });
}

module.exports = {
  recalculateListingRating,
  getReviews,
  getReviewById,
  createReview,
  updateReview,
  deleteReview,
};
