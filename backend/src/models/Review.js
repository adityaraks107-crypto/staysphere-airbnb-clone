const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Review = sequelize.define(
  'Review',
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
    bookingId: {
      type: DataTypes.UUID,
      allowNull: true,
      unique: true,
    },
    authorId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    rating: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: { args: [1], msg: 'Rating must be between 1 and 5' },
        max: { args: [5], msg: 'Rating must be between 1 and 5' },
      },
    },
    comment: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Review comment is required' },
        len: { args: [3, 2000], msg: 'Comment must be between 3 and 2000 characters' },
      },
    },
  },
  {
    tableName: 'reviews',
    indexes: [
      { fields: ['listing_id'] },
      { fields: ['author_id'] },
    ],
  }
);

module.exports = Review;
