const mongoose = require('mongoose');
const Item = require('../models/Item');
const Sale = require('../models/Sale');
const Shipment = require('../models/Shipment');
const Supplier = require('../models/Supplier');
const { HttpError } = require('../middleware/errorHandler');
const { requireObjectId, nonnegativeNumber } = require('../utils/input');
const { parseDateKey } = require('../utils/calendarDate');

const itemNumberFields = {
  currentStock: 'Current stock',
  leadTimeDays: 'Lead time',
  safetyStock: 'Safety stock',
  reorderQty: 'Reorder quantity',
  unitPrice: 'Unit price',
  unitProfit: 'Unit profit'
};

function itemFields(body, creating = false) {
  const fields = {};
  for (const key of ['name', 'sku']) {
    const value = body[key];
    if (value === undefined && !creating) continue;
    if (typeof value !== 'string' || !value.trim()) throw new HttpError(400, 'Item name and SKU must be nonblank text');
    fields[key] = value.trim();
  }
  for (const [key, label] of Object.entries(itemNumberFields)) {
    if (body[key] !== undefined) fields[key] = nonnegativeNumber(body[key], label);
  }
  if (body.expiryDate !== undefined) {
    const value = body.expiryDate;
    if (value === null || value === '') {
      fields.expiryDate = null;
    } else {
      const day = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T00:00:00\.000Z$/.test(value)
        ? value.slice(0, 10) : value;
      const date = parseDateKey(day);
      if (!date) throw new HttpError(400, 'Expiry date must be a valid calendar date in YYYY-MM-DD format');
      fields.expiryDate = date;
    }
  }
  if (body.supplier !== undefined) fields.supplier = body.supplier === '' ? null : body.supplier;
  return fields;
}

async function writeWithSupplier(user, supplier, writeItem) {
  if (supplier == null) return writeItem();
  const supplierId = requireObjectId(supplier, 'A valid supplier ID is required');
  return mongoose.connection.transaction(async session => {
    // Serialize linking with supplier deletion, which unlinks all of its items.
    const result = await Supplier.updateOne(
      { _id: supplierId, user },
      { $inc: { __v: 1 } },
      { session, timestamps: false }
    );
    if (!result.matchedCount) throw new HttpError(404, 'Supplier not found');
    return writeItem(session);
  });
}

exports.getItems = async (req, res, next) => {
  const user = req.user._id;
  try {
    const items = await Item.find({ user }).sort({ createdAt: -1 })
      .withOwnedSupplier(user, 'name leadTimeDays phone email');
    return res.json(items);
  } catch (error) {
    return next(error);
  }
};

exports.getItemById = async (req, res, next) => {
  const user = req.user._id;
  try {
    const _id = requireObjectId(req.params.id, 'A valid item ID is required');
    const item = await Item.findOne({ _id, user }).withOwnedSupplier(user, '_id').lean();
    if (!item) return res.status(404).json({ message: 'Item not found' });
    return res.json({ ...item, supplier: item.supplier?._id ?? null });
  } catch (error) {
    return next(error);
  }
};

exports.createItem = async (req, res, next) => {
  const user = req.user._id;
  try {
    const fields = itemFields(req.body ?? {}, true);
    const item = await writeWithSupplier(user, fields.supplier, session =>
      new Item({ ...fields, user }).save({ session })
    );
    return res.status(201).json(item);
  } catch (error) {
    return next(error);
  }
};

exports.updateItem = async (req, res, next) => {
  const user = req.user._id;
  try {
    const _id = requireObjectId(req.params.id, 'A valid item ID is required');
    const fields = itemFields(req.body ?? {});
    if (!Object.keys(fields).length) throw new HttpError(400, 'Supply at least one writable item field');

    const item = await writeWithSupplier(user, fields.supplier, async session => {
      const updated = await Item.findOneAndUpdate(
        { _id, user }, { $set: fields }, { new: true, runValidators: true, session }
      ).withOwnedSupplier(user, '_id').lean();
      if (!updated) throw new HttpError(404, 'Item not found');
      return updated;
    });
    return res.json({ ...item, supplier: item.supplier?._id ?? null });
  } catch (error) {
    return next(error);
  }
};

exports.deleteItem = async (req, res, next) => {
  const user = req.user._id;
  try {
    const _id = requireObjectId(req.params.id, 'A valid item ID is required');
    const deletedId = await mongoose.connection.transaction(async session => {
      const item = await Item.findOneAndDelete({ _id, user }, { session });
      if (!item) throw new HttpError(404, 'Item not found');

      const related = { user, item: item._id };
      await Sale.deleteMany(related, { session });
      await Shipment.deleteMany(related, { session });
      return item._id;
    });
    return res.json({ message: 'Item removed', deletedId });
  } catch (error) {
    return next(error);
  }
};
