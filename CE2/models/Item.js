const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User'
    },
    name: {
      type: String,
      required: [true, 'Please provide an item name'],
      trim: true
    },
    sku: {
      type: String,
      required: [true, 'Please provide a SKU'],
      trim: true
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      default: null
    },
    currentStock: {
      type: Number,
      required: [true, 'Please provide starting stock'],
      min: [0, 'Starting stock cannot be negative'],
      max: Number.MAX_SAFE_INTEGER,
      default: 0
    },
    leadTimeDays: {
      type: Number,
      required: [true, 'Please provide lead time in days'],
      min: [0, 'Lead time cannot be negative'],
      max: Number.MAX_SAFE_INTEGER,
      default: 0
    },
    safetyStock: {
      type: Number,
      required: [true, 'Please provide safety stock'],
      min: [0, 'Safety stock cannot be negative'],
      max: Number.MAX_SAFE_INTEGER,
      default: 0
    },
    reorderQty: {
      type: Number,
      min: [0, 'Reorder quantity cannot be negative'],
      max: Number.MAX_SAFE_INTEGER,
      default: 0
    },
    unitPrice: {
      type: Number,
      default: 0,
      min: 0,
      max: Number.MAX_SAFE_INTEGER
    },
    unitProfit: {
      type: Number,
      default: 0,
      min: 0,
      max: Number.MAX_SAFE_INTEGER
    },
    expiryDate: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Compound index to ensure uniqueness of SKU per user
itemSchema.index({ user: 1, sku: 1 }, { unique: true });
itemSchema.index({ user: 1, supplier: 1 });

itemSchema.query.withOwnedSupplier = function (user, select) {
  return this.populate({ path: 'supplier', select, match: { user } });
};

const Item = mongoose.model('Item', itemSchema);

module.exports = Item;
