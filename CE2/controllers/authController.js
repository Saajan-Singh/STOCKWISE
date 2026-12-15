const { randomUUID } = require('node:crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function sessionFor(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    businessName: user.businessName,
    token: jwt.sign({ id: String(user._id) }, process.env.JWT_SECRET, {
      algorithm: 'HS256',
      expiresIn: '30d',
      jwtid: randomUUID()
    })
  };
}

exports.registerUser = async (req, res, next) => {
  const { name, password, businessName } = req.body ?? {};
  const email = normalizeEmail(req.body?.email);
  if (typeof name !== 'string' || !name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: 'A name and valid email are required' });
  }
  if (typeof password !== 'string' || !password.trim() || Array.from(password).length < 8 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ message: 'Password must contain at least 8 characters and fit within 72 UTF-8 bytes' });
  }
  if (businessName !== undefined && (typeof businessName !== 'string' || !businessName.trim())) {
    return res.status(400).json({ message: 'Business name must be nonblank text' });
  }

  try {
    const user = await User.create({ name, email, password, businessName });
    return res.status(201).json(sessionFor(user));
  } catch (error) {
    return next(error);
  }
};

exports.loginUser = async (req, res, next) => {
  const email = normalizeEmail(req.body?.email);
  const password = req.body?.password;
  if (!email || typeof password !== 'string' || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    const user = await User.findOne({ email }).select('+password');
    if (!user?.password || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    return res.json(sessionFor(user));
  } catch (error) {
    return next(error);
  }
};
