const mongoose = require('mongoose');
const { HttpError } = require('../middleware/errorHandler');

function requireObjectId(value, message) {
  if (!mongoose.isObjectIdOrHexString(value)) throw new HttpError(400, message);
  return value;
}

function nonnegativeNumber(value, label) {
  const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (!Number.isFinite(number) || number < 0 || number > Number.MAX_SAFE_INTEGER) {
    throw new HttpError(400, `${label} must be a finite nonnegative number within the safe numeric range`);
  }
  return number;
}

function isPositiveQuantity(value) {
  return Number.isSafeInteger(value) && value > 0;
}

module.exports = { requireObjectId, nonnegativeNumber, isPositiveQuantity };
