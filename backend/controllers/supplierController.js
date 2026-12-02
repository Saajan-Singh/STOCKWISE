const mongoose = require('mongoose');
const Item = require('../models/Item');
const Supplier = require('../models/Supplier');

function supplierFields(body) {
  const { name, phone, email, leadTimeDays } = body;
  return { name, phone, email, leadTimeDays };
}

function validItemIds(ids) {
  return ids === undefined || (Array.isArray(ids) && ids.every(id => mongoose.isObjectIdOrHexString(id)));
}

function sendError(error, res, next) {
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ message: error.message });
  }
  next(error);
}

async function linkItems(user, supplier, ids, session) {
  if (!ids.length) return;
  await Item.updateMany(
    { user, _id: { $in: ids }, supplier: { $ne: supplier } },
    { $set: { supplier } },
    { session }
  );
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
        linkedBySupplier.get(String(supplier)).push({ _id, name, sku });
      }
    }
    res.json(suppliers.map(supplier => ({
      ...supplier,
      linkedItems: linkedBySupplier.get(String(supplier._id))
    })));
  } catch (error) {
    sendError(error, res, next);
  }
};

exports.createSupplier = async (req, res, next) => {
  const user = req.user._id;
  const fields = supplierFields(req.body ?? {});
  const { linkedItemIds } = req.body ?? {};
  if (typeof fields.name !== 'string' || !fields.name.trim()) {
    return res.status(400).json({ message: 'Supplier name is required' });
  }
  if (!validItemIds(linkedItemIds)) {
    return res.status(400).json({ message: 'Linked SKUs must be an array of valid item IDs' });
  }

  try {
    const supplier = linkedItemIds?.length
      ? await mongoose.connection.transaction(async session => {
        const record = await new Supplier({ user, ...fields }).save({ session });
        await linkItems(user, record._id, linkedItemIds, session);
        return record;
      })
      : await Supplier.create({ user, ...fields });
    res.status(201).json(supplier);
  } catch (error) {
    sendError(error, res, next);
  }
};

exports.updateSupplier = async (req, res, next) => {
  const user = req.user._id;
  const { id } = req.params;
  const fields = supplierFields(req.body ?? {});
  const { linkedItemIds } = req.body ?? {};
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ message: 'A valid supplier ID is required' });
  }
  if (fields.name !== undefined && (typeof fields.name !== 'string' || !fields.name.trim())) {
    return res.status(400).json({ message: 'Supplier name is required' });
  }
  if (!validItemIds(linkedItemIds)) {
    return res.status(400).json({ message: 'Linked SKUs must be an array of valid item IDs' });
  }

  try {
    const update = session => Supplier.findOneAndUpdate(
      { _id: id, user },
      { $set: fields },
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
    sendError(error, res, next);
  }
};

exports.deleteSupplier = async (req, res, next) => {
  const user = req.user._id;
  const { id } = req.params;
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ message: 'A valid supplier ID is required' });
  }

  try {
    const supplier = await mongoose.connection.transaction(async session => {
      const record = await Supplier.findOneAndDelete({ _id: id, user }, { session });
      if (!record) return null;
      await Item.updateMany({ user, supplier: record._id }, { $set: { supplier: null } }, { session });
      return record;
    });
    if (!supplier) return res.status(404).json({ message: 'Supplier not found' });
    res.json({ message: 'Supplier removed', deletedId: supplier._id });
  } catch (error) {
    sendError(error, res, next);
  }
};
