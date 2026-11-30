const mongoose = require('mongoose');
const Item = require('../models/Item');
const Shipment = require('../models/Shipment');

exports.getShipments = async (req, res, next) => {
  const user = req.user._id;

  try {
    const shipments = await Shipment.find({ user })
      .sort({ createdAt: -1, _id: -1 })
      .populate({ path: 'item', select: 'name sku currentStock', match: { user } });
    res.json(shipments);
  } catch (error) {
    next(error);
  }
};

exports.createShipment = async (req, res, next) => {
  const { itemId, item: itemRef, quantity, expectedDate, supplierName, shipmentCode } = req.body || {};
  const item = itemId ?? itemRef;
  const user = req.user._id;

  if (!mongoose.isObjectIdOrHexString(item)) {
    return res.status(400).json({ message: 'A valid item ID is required' });
  }

  try {
    if (!(await Item.exists({ _id: item, user }))) {
      return res.status(404).json({ message: 'Item not found in your inventory' });
    }

    const shipment = await Shipment.create({ user, item, quantity, expectedDate, supplierName, shipmentCode });
    res.status(201).json(shipment);
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    next(error);
  }
};

exports.receiveShipment = async (req, res, next) => {
  const { id } = req.params;
  const user = req.user._id;

  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ message: 'A valid shipment ID is required' });
  }

  try {
    const result = await mongoose.connection.transaction(async session => {
      const shipment = await Shipment.findOne({ _id: id, user }).session(session);
      if (!shipment) return { status: 404, message: 'Shipment not found' };
      if (shipment.status !== 'in_transit') return { status: 400, message: 'Only in-transit shipments can be marked received' };

      const updatedItem = await Item.findOneAndUpdate(
        { _id: shipment.item, user },
        { $inc: { currentStock: shipment.quantity } },
        { new: true, session }
      );
      if (!updatedItem) return { status: 404, message: 'Item not found in your inventory' };

      shipment.status = 'received';
      shipment.receivedAt = new Date();
      await shipment.save({ session });

      return { shipment, updatedItem };
    });

    if (result.status) return res.status(result.status).json({ message: result.message });
    res.json(result);
  } catch (error) {
    next(error);
  }
};

exports.markShipmentNotReceived = async (req, res, next) => {
  const { id } = req.params;
  const user = req.user._id;

  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ message: 'A valid shipment ID is required' });
  }

  try {
    const shipment = await Shipment.findOneAndUpdate(
      { _id: id, user, status: 'in_transit' },
      { $set: { status: 'not_received' } },
      { new: true, runValidators: true }
    );
    if (!shipment) {
      return res.status(400).json({ message: 'Shipment not found or no longer in transit' });
    }

    res.json({ shipment });
  } catch (error) {
    next(error);
  }
};
