const { randomBytes } = require('node:crypto');
const mongoose = require('mongoose');
const { parseDateKey } = require('../utils/calendarDate');
const { isPositiveQuantity } = require('../utils/input');

const shipmentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  shipmentCode: { type: String, trim: true, default: () => `SHP-${randomBytes(6).toString('hex').toUpperCase()}` },
  item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
  quantity: { type: Number, required: true, validate: [isPositiveQuantity, 'Quantity must be a positive whole number'] },
  supplierName: { type: String, trim: true, default: 'Direct Supplier' },
  expectedDate: {
    type: String,
    required: true,
    validate: [value => Boolean(parseDateKey(value)), 'Expected date must be a valid calendar date in YYYY-MM-DD format']
  },
  status: { type: String, enum: ['in_transit', 'received', 'not_received'], default: 'in_transit' },
  receivedAt: { type: Date, default: null }
}, { timestamps: true });

shipmentSchema.index({ user: 1, status: 1, expectedDate: 1 });
shipmentSchema.index({ user: 1, item: 1 });

module.exports = mongoose.model('Shipment', shipmentSchema);
