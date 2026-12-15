const { STATUS_CODES } = require('node:http');

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof HttpError) {
    return res.status(error.status).json({ message: error.message });
  }
  if (error.code === 11000) {
    const message = error.keyPattern?.sku ? 'An item with this SKU already exists'
      : error.keyPattern?.email ? 'User already exists' : 'A record with these values already exists';
    return res.status(400).json({ message });
  }
  if (error.name === 'ValidationError') {
    const message = Object.values(error.errors).map(fieldError =>
      fieldError.name === 'CastError' ? `Invalid value for ${fieldError.path}` : fieldError.message
    ).join('. ');
    return res.status(400).json({ message: message || 'Invalid input' });
  }
  if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid identifier or field value' });
  if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON body' });
  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ message: STATUS_CODES[error.status] ?? 'Invalid request' });
  }

  console.error('StockWise request failed', error.name, error.code ?? '');
  return res.status(500).json({ message: 'Internal server error' });
}

module.exports = errorHandler;
module.exports.HttpError = HttpError;
