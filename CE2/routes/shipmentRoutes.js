const express = require('express');
const protect = require('../middleware/auth');
const { getShipments, createShipment, markShipmentReceived, markShipmentNotReceived } = require('../controllers/shipmentController');

const router = express.Router();
router.use(protect);
router.route('/').get(getShipments).post(createShipment);
router.patch('/:id/receive', markShipmentReceived);
router.patch('/:id/not-received', markShipmentNotReceived);

module.exports = router;
