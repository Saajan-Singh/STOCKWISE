const mongoose = require('mongoose');
const Item = require('../models/Item');
const Sale = require('../models/Sale');
const Shipment = require('../models/Shipment');
const Supplier = require('../models/Supplier');

async function writeWithSupplier(user, supplier, writeItem) {
  const supplierId = supplier === '' ? null : supplier;
  if (supplierId == null) return writeItem(supplierId);
  if (!mongoose.isObjectIdOrHexString(supplierId)) {
    throw new mongoose.Error.ValidatorError({ path: 'supplier', message: 'A valid supplier ID is required' });
  }
  return mongoose.connection.transaction(async session => {
    // Take a write lock on the owned supplier so deletion and linking cannot race.
    const result = await Supplier.updateOne(
      { _id: supplierId, user },
      { $inc: { __v: 1 } },
      { session, timestamps: false }
    );
    if (!result.matchedCount) {
      throw new mongoose.Error.ValidatorError({ path: 'supplier', message: 'Supplier not found' });
    }
    return writeItem(supplierId, session);
  });
}

// @desc    Get all items for the logged-in user
// @route   GET /api/items
// @access  Private
exports.getItems = async (req, res) => {
  try {
    const user = req.user._id;
    const items = await Item.find({ user }).sort({ createdAt: -1 })
      .populate({ path: 'supplier', select: 'name leadTimeDays phone email', match: { user } });
    res.json(items);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get single item by ID
// @route   GET /api/items/:id
// @access  Private
exports.getItemById = async (req, res) => {
  try {
    const item = await Item.findOne({ _id: req.params.id, user: req.user._id });
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }
    res.json(item);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Create a new inventory item
// @route   POST /api/items
// @access  Private
exports.createItem = async (req, res) => {
  const { name, sku, currentStock, leadTimeDays, safetyStock, reorderQty, unitPrice, unitProfit, expiryDate, supplier } = req.body;
  const user = req.user._id;

  try {
    if (!name || !sku) {
      return res.status(400).json({ message: 'Item name and SKU are required' });
    }

    const existingItem = await Item.findOne({ user, sku });
    if (existingItem) {
      return res.status(400).json({ message: 'An item with this SKU already exists' });
    }

    const item = await writeWithSupplier(user, supplier, (supplierId, session) => new Item({
      user,
      name: name.trim(),
      sku: sku.trim(),
      currentStock: Number(currentStock) || 0,
      leadTimeDays: Number(leadTimeDays) || 0,
      safetyStock: Number(safetyStock) || 0,
      reorderQty: Number(reorderQty) || 0,
      unitPrice,
      unitProfit,
      expiryDate,
      supplier: supplierId
    }).save({ session }));

    res.status(201).json(item);
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'ValidatorError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Update an item
// @route   PUT /api/items/:id
// @access  Private
exports.updateItem = async (req, res) => {
  const user = req.user._id;
  const { name, sku, currentStock, leadTimeDays, safetyStock, reorderQty, unitPrice, unitProfit, expiryDate, supplier } = req.body;

  try {
    const updatedItem = await writeWithSupplier(user, supplier, async (supplierId, session) => {
      const item = await Item.findOne({ _id: req.params.id, user }).session(session ?? null);
      if (!item) return null;

      if (sku && sku !== item.sku) {
        const existingSku = await Item.findOne({ user, sku }).session(session ?? null);
        if (existingSku) {
          throw new mongoose.Error.ValidatorError({ path: 'sku', message: 'An item with this SKU already exists' });
        }
        item.sku = sku.trim();
      }

      if (name !== undefined) item.name = name.trim();
      if (currentStock !== undefined) item.currentStock = Number(currentStock);
      if (leadTimeDays !== undefined) item.leadTimeDays = Number(leadTimeDays);
      if (safetyStock !== undefined) item.safetyStock = Number(safetyStock);
      if (reorderQty !== undefined) item.reorderQty = Number(reorderQty);
      if (unitPrice !== undefined) item.unitPrice = unitPrice;
      if (unitProfit !== undefined) item.unitProfit = unitProfit;
      if (expiryDate !== undefined) item.expiryDate = expiryDate;
      if (supplierId !== undefined) item.supplier = supplierId;
      return item.save({ session });
    });

    if (!updatedItem) return res.status(404).json({ message: 'Item not found' });
    res.json(updatedItem);
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'ValidatorError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Delete an item and its associated sales and shipments
// @route   DELETE /api/items/:id
// @access  Private
exports.deleteItem = async (req, res) => {
  const user = req.user._id;

  try {
    const item = await Item.findOneAndDelete({ _id: req.params.id, user });
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    const related = { user, item: item._id };
    await Promise.all([Sale.deleteMany(related), Shipment.deleteMany(related)]);

    res.status(200).json({ message: 'Item removed', deletedId: item._id });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
