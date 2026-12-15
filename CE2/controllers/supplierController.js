const mongoose = require('mongoose');
const Item = require('../models/Item');
const Supplier = require('../models/Supplier');
const { HttpError } = require('../middleware/errorHandler');
const { requireObjectId, nonnegativeNumber } = require('../utils/input');

function supplierFields(body, creating = false) {
  const { name, phone, email, leadTimeDays } = body;
  if ((creating || name !== undefined) && (typeof name !== 'string' || !name.trim())) {
    throw new HttpError(400, 'Supplier name is required');
  }
  const fields = {};
  for (const [key, value] of Object.entries({ name, phone, email })) {
    if (value === undefined) continue;
    if (typeof value !== 'string') throw new HttpError(400, `Supplier ${key} must be text`);
    fields[key] = value.trim();
  }
  if (leadTimeDays !== undefined) fields.leadTimeDays = nonnegativeNumber(leadTimeDays, 'Lead time');
  return fields;
}

function linkedIds(ids) {
  if (ids === undefined) return undefined;
  if (!Array.isArray(ids) || !ids.every(id => mongoose.isObjectIdOrHexString(id))) {
    throw new HttpError(400, 'Linked SKUs must be an array of valid item IDs');
  }
  return [...new Set(ids.map(id => String(id).toLowerCase()))];
}

async function linkItems(user, supplier, ids, session) {
  if (!ids.length) return;
  const result = await Item.updateMany(
    { user, _id: { $in: ids } },
    { $set: { supplier } },
    { session }
  );
  if (result.matchedCount !== ids.length) {
    throw new HttpError(404, 'One or more linked items are not in your inventory');
  }
}

exports.getSuppliers = async (req, res, next) => {
  const user = req.user._id;
  try {
    const suppliers = await Supplier.find({ user }).sort({ name: 1, _id: 1 }).lean();
    const linkedBySupplier = new Map(suppliers.map(supplier => [String(supplier._id), []]));
    if (suppliers.length) {
      const items = await Item.find({ user, supplier: { $in: suppliers.map(supplier => supplier._id) } })
        .select('_id name sku supplier')
        .sort({ sku: 1 })
        .lean();
      for (const { _id, name, sku, supplier } of items) {
        linkedBySupplier.get(String(supplier))?.push({ _id, name, sku });
      }
    }
    res.json(suppliers.map(supplier => ({
      ...supplier,
      linkedItems: linkedBySupplier.get(String(supplier._id))
    })));
  } catch (error) {
    next(error);
  }
};

exports.createSupplier = async (req, res, next) => {
  const user = req.user._id;
  try {
    const fields = supplierFields(req.body ?? {}, true);
    const linkedItemIds = linkedIds(req.body?.linkedItemIds);
    const supplier = linkedItemIds?.length
      ? await mongoose.connection.transaction(async session => {
        const record = await new Supplier({ user, ...fields }).save({ session });
        await linkItems(user, record._id, linkedItemIds, session);
        return record;
      })
      : await Supplier.create({ user, ...fields });
    res.status(201).json(supplier);
  } catch (error) {
    next(error);
  }
};

exports.updateSupplier = async (req, res, next) => {
  const user = req.user._id;
  try {
    const _id = requireObjectId(req.params.id, 'A valid supplier ID is required');
    const fields = supplierFields(req.body ?? {});
    const linkedItemIds = linkedIds(req.body?.linkedItemIds);
    const hasFields = Object.keys(fields).length > 0;
    if (!hasFields && linkedItemIds === undefined) {
      throw new HttpError(400, 'Supply at least one writable supplier field');
    }
    const update = session => Supplier.findOneAndUpdate(
      { _id, user },
      hasFields ? { $set: fields } : { $inc: { __v: 1 } },
      { new: true, runValidators: true, session }
    );
    const supplier = linkedItemIds === undefined
      ? await update()
      : await mongoose.connection.transaction(async session => {
        const record = await update(session);
        if (!record) return null;
        await Item.updateMany(
          { user, supplier: record._id, _id: { $nin: linkedItemIds } },
          { $set: { supplier: null } },
          { session }
        );
        await linkItems(user, record._id, linkedItemIds, session);
        return record;
      });
    if (!supplier) return res.status(404).json({ message: 'Supplier not found' });
    res.json(supplier);
  } catch (error) {
    next(error);
  }
};

exports.deleteSupplier = async (req, res, next) => {
  const user = req.user._id;
  try {
    const _id = requireObjectId(req.params.id, 'A valid supplier ID is required');
    const supplier = await mongoose.connection.transaction(async session => {
      const record = await Supplier.findOneAndDelete({ _id, user }, { session });
      if (!record) return null;
      await Item.updateMany({ user, supplier: record._id }, { $set: { supplier: null } }, { session });
      return record;
    });
    if (!supplier) return res.status(404).json({ message: 'Supplier not found' });
    res.json({ message: 'Supplier removed', deletedId: supplier._id });
  } catch (error) {
    next(error);
  }
};
