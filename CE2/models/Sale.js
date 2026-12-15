const mongoose = require('mongoose');
const { parseDateKey } = require('../utils/calendarDate');
const { isPositiveQuantity } = require('../utils/input');

const saleSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User'
    },
    item: {
      type: mongoose.Schema.Types.ObjectId,
      required: [true, 'Item reference is required'],
      ref: 'Item'
    },
    quantitySold: {
      type: Number,
      required: [true, 'Quantity sold is required'],
      validate: [isPositiveQuantity, 'Quantity sold must be a positive whole number']
    },
    unitPriceAtSale: {
      type: Number,
      default: null,
      min: 0
    },
    unitProfitAtSale: {
      type: Number,
      default: null,
      min: 0
    },
    date: {
      type: String,
      required: [true, 'Sale date is required (YYYY-MM-DD)'],
      validate: [value => Boolean(parseDateKey(value)), 'Sale date must be a valid calendar date in YYYY-MM-DD format']
    }
  },
  {
    timestamps: true
  }
);

// Index for fast querying by user and date
saleSchema.index({ user: 1, date: -1 });
saleSchema.index({ user: 1, item: 1 });

const Sale = mongoose.model('Sale', saleSchema);

module.exports = Sale;
