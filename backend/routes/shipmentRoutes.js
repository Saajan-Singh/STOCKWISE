const express = require('express');
const protect = require('../middleware/auth');
const { getShipments, createShipment, receiveShipment } = require('../controllers/shipmentController');

const router = express.Router();
router.use(protect);
router.route('/').get(getShipments).post(createShipment);
router.patch('/:id/receive', receiveShipment);

module.exports = router;
