const { Op } = require('sequelize');
const AppError = require('./AppError');

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Parse a YYYY-MM-DD string into a UTC midnight Date and verify calendar validity.
 */
function parseDateOnly(dateStr, fieldName = 'date') {
  if (typeof dateStr !== 'string' || !DATE_ONLY_REGEX.test(dateStr)) {
    throw new AppError(`${fieldName} must be in YYYY-MM-DD format`, 400);
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new AppError(`${fieldName} is not a valid calendar date`, 400);
  }
  return parsed;
}

/**
 * Compute stay length in nights and validate checkOut > checkIn.
 */
function calculateNights(checkInStr, checkOutStr) {
  const checkInDate = parseDateOnly(checkInStr, 'checkIn');
  const checkOutDate = parseDateOnly(checkOutStr, 'checkOut');
  const nights = Math.round((checkOutDate.getTime() - checkInDate.getTime()) / MS_PER_DAY);
  if (nights < 1) {
    throw new AppError('checkOut must be at least 1 day after checkIn', 400);
  }
  return nights;
}

/**
 * Determine whether two half-open [checkIn, checkOut) intervals overlap.
 * Same-day checkout and next-guest check-in are allowed.
 */
function datesOverlap(checkInA, checkOutA, checkInB, checkOutB) {
  return checkInA < checkOutB && checkOutA > checkInB;
}

/**
 * Build Sequelize WHERE clause matching active bookings that overlap [checkIn, checkOut).
 */
function buildOverlapWhere(listingId, checkIn, checkOut, excludeBookingId = null) {
  const where = {
    listingId,
    status: { [Op.in]: ['pending', 'confirmed'] },
    checkIn: { [Op.lt]: checkOut },
    checkOut: { [Op.gt]: checkIn },
  };
  if (excludeBookingId) {
    where.id = { [Op.ne]: excludeBookingId };
  }
  return where;
}

module.exports = {
  parseDateOnly,
  calculateNights,
  datesOverlap,
  buildOverlapWhere,
};
