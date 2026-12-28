const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const BOOKING_STATUSES = ['pending', 'confirmed', 'cancelled', 'completed'];

const Booking = sequelize.define(
  'Booking',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    listingId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    guestId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    checkIn: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      validate: {
        isDate: { msg: 'checkIn must be a valid YYYY-MM-DD date' },
      },
    },
    checkOut: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      validate: {
        isDate: { msg: 'checkOut must be a valid YYYY-MM-DD date' },
        isAfterCheckIn(value) {
          if (this.checkIn && value <= this.checkIn) {
            throw new Error('checkOut must be strictly after checkIn');
          }
        },
      },
    },
    guestsCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: { args: [1], msg: 'At least 1 guest is required' },
      },
    },
    nights: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: { args: [1], msg: 'Booking must be at least 1 night' },
      },
    },
    totalPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: {
        min: { args: [0], msg: 'totalPrice cannot be negative' },
      },
      get() {
        const raw = this.getDataValue('totalPrice');
        return raw === null || raw === undefined ? null : Number(raw);
      },
    },
    status: {
      type: DataTypes.ENUM(...BOOKING_STATUSES),
      allowNull: false,
      defaultValue: 'confirmed',
    },
  },
  {
    tableName: 'bookings',
    indexes: [
      { fields: ['listing_id', 'status', 'check_in', 'check_out'] },
      { fields: ['guest_id'] },
    ],
  }
);

Booking.STATUSES = BOOKING_STATUSES;

module.exports = Booking;
