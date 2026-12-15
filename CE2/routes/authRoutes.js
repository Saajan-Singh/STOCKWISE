const express = require('express');
const { rateLimit } = require('express-rate-limit');
const router = express.Router();
const { registerUser, loginUser } = require('../controllers/authController');

const limitAuthRequests = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts. Try again later.' }
});

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

router.post('/register', limitAuthRequests, registerUser);
router.post('/login', limitAuthRequests, loginUser);

module.exports = router;
