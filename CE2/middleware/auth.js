const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');

async function protect(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const token = req.get('authorization')?.match(/^Bearer +(\S+)$/i)?.[1];
  if (!token) return res.status(401).json({ message: 'A bearer token is required' });

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
  if (!mongoose.isObjectIdOrHexString(decoded?.id) || !Number.isFinite(decoded.exp)) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }

  try {
    req.user = await User.findById(decoded.id).select('-password');
    if (!req.user) return res.status(401).json({ message: 'Invalid session' });
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = protect;
