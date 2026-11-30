const { randomBytes } = require('node:crypto');
const mongoose = require('mongoose');

const shipmentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  shipmentCode: { type: String, trim: true, default: () => `SHP-${randomBytes(6).toString('hex').toUpperCase()}` },
  item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
  quantity: { type: Number, required: true, min: 1, validate: Number.isFinite },
  supplierName: { type: String, trim: true, default: 'Direct Supplier' },
  expectedDate: {
    type: String,
    required: true,
    validate: {
      validator(value) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
        const date = new Date(value);
        return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
      },
      message: 'Expected date must be a valid date in YYYY-MM-DD format'
    }
  },
  status: { type: String, enum: ['in_transit', 'received', 'not_received'], default: 'in_transit' },
  receivedAt: { type: Date, default: null }
}, { timestamps: true });

shipmentSchema.index({ user: 1, status: 1, expectedDate: 1 });

module.exports = mongoose.model('Shipment', shipmentSchema);
