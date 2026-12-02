const express = require('express');
const protect = require('../middleware/auth');
const { getSuppliers, createSupplier, updateSupplier, deleteSupplier } = require('../controllers/supplierController');

const router = express.Router();
router.use(protect);
router.route('/').get(getSuppliers).post(createSupplier);
router.route('/:id').put(updateSupplier).delete(deleteSupplier);

module.exports = router;
