const mongoose = require('mongoose');

const supplierSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: [true, 'Supplier name is required'], trim: true },
  phone: { type: String, trim: true },
  email: { type: String, trim: true },
  leadTimeDays: { type: Number, required: true, min: 1, max: Number.MAX_SAFE_INTEGER, default: 3 }
}, { timestamps: true });

module.exports = mongoose.model('Supplier', supplierSchema);
