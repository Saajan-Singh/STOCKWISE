const mongoose = require('mongoose');
const Item = require('../models/Item');
const Shipment = require('../models/Shipment');
const Supplier = require('../models/Supplier');
const { HttpError } = require('../middleware/errorHandler');
const { requireObjectId, isPositiveQuantity } = require('../utils/input');
const { parseDateKey } = require('../utils/calendarDate');

async function unavailableShipment(_id, user, session) {
  if (!(await Shipment.exists({ _id, user }).session(session ?? null))) {
    throw new HttpError(404, 'Shipment not found');
  }
  throw new HttpError(400, 'Shipment is no longer in transit');
}

exports.getShipments = async (req, res, next) => {
  const user = req.user._id;
  try {
    const shipments = await Shipment.find({ user })
      .sort({ createdAt: -1, _id: -1 })
      .populate({ path: 'item', select: 'name sku currentStock', match: { user } });
    return res.json(shipments);
  } catch (error) {
    return next(error);
  }
};

exports.createShipment = async (req, res, next) => {
  const { itemId, item: itemRef, quantity, expectedDate, supplier, supplierId, supplierName, shipmentCode } = req.body ?? {};
  const user = req.user._id;
  try {
    const item = requireObjectId(itemId ?? itemRef, 'A valid item ID is required');
    const supplierRef = supplier ?? supplierId;
    if (supplierRef != null) requireObjectId(supplierRef, 'A valid supplier ID is required');
    if (!isPositiveQuantity(quantity)) throw new HttpError(400, 'Quantity must be a positive whole number');
    if (!parseDateKey(expectedDate)) throw new HttpError(400, 'Expected date must be a valid calendar date in YYYY-MM-DD format');
    if (supplierName != null && typeof supplierName !== 'string') throw new HttpError(400, 'Supplier name must be text');
    if (shipmentCode != null && typeof shipmentCode !== 'string') throw new HttpError(400, 'Shipment code must be text');

    const shipment = await mongoose.connection.transaction(async session => {
      let name = supplierName?.trim() || undefined;
      if (supplierRef != null) {
        const vendor = await Supplier.findOne({ _id: supplierRef, user }).select('name').session(session).lean();
        if (!vendor) throw new HttpError(404, 'Supplier not found');
        name = vendor.name;
      }

      // Write to the item so creation and the item deletion cascade are serialized.
      const ownedItem = await Item.updateOne({ _id: item, user }, { $inc: { __v: 1 } }, { session, timestamps: false });
      if (!ownedItem.matchedCount) throw new HttpError(404, 'Item not found in your inventory');

      return new Shipment({
        user, item, quantity, expectedDate, supplierName: name, shipmentCode: shipmentCode?.trim() || undefined
      }).save({ session });
    });
    return res.status(201).json(shipment);
  } catch (error) {
    return next(error);
  }
};

exports.markShipmentReceived = async (req, res, next) => {
  const user = req.user._id;
  try {
    const _id = requireObjectId(req.params.id, 'A valid shipment ID is required');
    const result = await mongoose.connection.transaction(async session => {
      const shipment = await Shipment.findOneAndUpdate(
        { _id, user, status: 'in_transit' },
        { $set: { status: 'received', receivedAt: new Date() } },
        { new: true, runValidators: true, session }
      );
      if (!shipment) return unavailableShipment(_id, user, session);

      // Older shipments may have fractional quantities. Only accept safe stock increments.
      const { item, quantity } = shipment;
      if (!Number.isFinite(quantity) || quantity < 1 || quantity > Number.MAX_SAFE_INTEGER) {
        throw new HttpError(400, 'Shipment quantity cannot be added to inventory');
      }
      const updatedItem = await Item.findOneAndUpdate(
        { _id: item, user, currentStock: { $gte: 0, $lte: Number.MAX_SAFE_INTEGER - quantity } },
        { $inc: { currentStock: quantity } },
        { new: true, session }
      ).withOwnedSupplier(user, '_id').lean();
      if (!updatedItem) {
        if (!(await Item.exists({ _id: item, user }).session(session))) {
          throw new HttpError(404, 'The item for this shipment is no longer in your inventory');
        }
        throw new HttpError(400, 'Receiving this shipment would put stock outside the safe numeric range');
      }

      return { shipment, updatedItem: { ...updatedItem, supplier: updatedItem.supplier?._id ?? null } };
    });
    return res.json(result);
  } catch (error) {
    return next(error);
  }
};

exports.markShipmentNotReceived = async (req, res, next) => {
  const user = req.user._id;
  try {
    const _id = requireObjectId(req.params.id, 'A valid shipment ID is required');
    const shipment = await Shipment.findOneAndUpdate(
      { _id, user, status: 'in_transit' },
      { $set: { status: 'not_received' } },
      { new: true, runValidators: true }
    );
    if (!shipment) await unavailableShipment(_id, user);
    return res.json({ shipment });
  } catch (error) {
    return next(error);
  }
};
