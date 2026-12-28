const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const parseDecimal = (field) =>
  function getDecimal() {
    const raw = this.getDataValue(field);
    return raw === null || raw === undefined ? null : Number(raw);
  };

const PROPERTY_TYPES = ['apartment', 'house', 'villa', 'cabin', 'loft', 'studio'];

const Listing = sequelize.define(
  'Listing',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    hostId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    title: {
      type: DataTypes.STRING(140),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Title is required' },
        len: { args: [5, 140], msg: 'Title must be between 5 and 140 characters' },
      },
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Description is required' },
        len: { args: [10, 5000], msg: 'Description must be between 10 and 5000 characters' },
      },
    },
    propertyType: {
      type: DataTypes.ENUM(...PROPERTY_TYPES),
      allowNull: false,
      defaultValue: 'apartment',
    },
    address: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Address is required' },
      },
    },
    city: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'City is required' },
      },
    },
    country: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Country is required' },
      },
    },
    latitude: {
      type: DataTypes.DECIMAL(9, 6),
      allowNull: false,
      validate: {
        min: { args: [-90], msg: 'Latitude must be >= -90' },
        max: { args: [90], msg: 'Latitude must be <= 90' },
      },
      get: parseDecimal('latitude'),
    },
    longitude: {
      type: DataTypes.DECIMAL(9, 6),
      allowNull: false,
      validate: {
        min: { args: [-180], msg: 'Longitude must be >= -180' },
        max: { args: [180], msg: 'Longitude must be <= 180' },
      },
      get: parseDecimal('longitude'),
    },
    pricePerNight: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: {
        min: { args: [1], msg: 'Price per night must be at least 1' },
      },
      get: parseDecimal('pricePerNight'),
    },
    maxGuests: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 2,
      validate: {
        min: { args: [1], msg: 'maxGuests must be at least 1' },
      },
    },
    bedrooms: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      validate: {
        min: { args: [0], msg: 'bedrooms cannot be negative' },
      },
    },
    bathrooms: {
      type: DataTypes.DECIMAL(3, 1),
      allowNull: false,
      defaultValue: 1,
      validate: {
        min: { args: [0.5], msg: 'bathrooms must be at least 0.5' },
      },
      get: parseDecimal('bathrooms'),
    },
    amenities: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: [],
    },
    images: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: [],
    },
    averageRating: {
      type: DataTypes.DECIMAL(3, 2),
      allowNull: false,
      defaultValue: 0,
      get: parseDecimal('averageRating'),
    },
    reviewCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    tableName: 'listings',
    indexes: [
      { fields: ['host_id'] },
      { fields: ['city'] },
      { fields: ['property_type'] },
      { fields: ['price_per_night'] },
      { fields: ['is_active'] },
    ],
  }
);

Listing.PROPERTY_TYPES = PROPERTY_TYPES;

module.exports = Listing;
