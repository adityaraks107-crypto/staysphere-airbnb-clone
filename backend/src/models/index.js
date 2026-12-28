const { sequelize } = require('../config/database');
const User = require('./User');
const Listing = require('./Listing');
const Booking = require('./Booking');
const Review = require('./Review');

// User <-> Listing (Host owns listings)
User.hasMany(Listing, {
  foreignKey: 'hostId',
  as: 'listings',
  onDelete: 'CASCADE',
});
Listing.belongsTo(User, {
  foreignKey: 'hostId',
  as: 'host',
});

// User <-> Booking (Guest books stays)
User.hasMany(Booking, {
  foreignKey: 'guestId',
  as: 'bookings',
  onDelete: 'CASCADE',
});
Booking.belongsTo(User, {
  foreignKey: 'guestId',
  as: 'guest',
});

// Listing <-> Booking
Listing.hasMany(Booking, {
  foreignKey: 'listingId',
  as: 'bookings',
  onDelete: 'CASCADE',
});
Booking.belongsTo(Listing, {
  foreignKey: 'listingId',
  as: 'listing',
});

// Listing <-> Review
Listing.hasMany(Review, {
  foreignKey: 'listingId',
  as: 'reviews',
  onDelete: 'CASCADE',
});
Review.belongsTo(Listing, {
  foreignKey: 'listingId',
  as: 'listing',
});

// User <-> Review
User.hasMany(Review, {
  foreignKey: 'authorId',
  as: 'reviews',
  onDelete: 'CASCADE',
});
Review.belongsTo(User, {
  foreignKey: 'authorId',
  as: 'author',
});

// Booking <-> Review (at most one review per booking)
Booking.hasOne(Review, {
  foreignKey: 'bookingId',
  as: 'review',
  onDelete: 'SET NULL',
});
Review.belongsTo(Booking, {
  foreignKey: 'bookingId',
  as: 'booking',
});

module.exports = {
  sequelize,
  User,
  Listing,
  Booking,
  Review,
};
