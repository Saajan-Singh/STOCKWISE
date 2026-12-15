const mongoose = require('mongoose');
const Sale = require('../models/Sale');
const Item = require('../models/Item');
const { HttpError } = require('../middleware/errorHandler');
const { requireObjectId, isPositiveQuantity } = require('../utils/input');
const { calendarKeyInZone, parseDateKey, resolveTimeZone } = require('../utils/calendarDate');

exports.getSales = async (req, res, next) => {
  const user = req.user._id;
  try {
    const sales = await Sale.find({ user })
      .populate({ path: 'item', select: 'name sku currentStock unitPrice unitProfit', match: { user } })
      .sort({ date: -1, createdAt: -1 });
    return res.json(sales);
  } catch (error) {
    return next(error);
  }
};

exports.logSale = async (req, res, next) => {
  const { itemId, item: itemRef, quantity, quantitySold, date, timeZone } = req.body ?? {};
  const qty = quantitySold === undefined ? quantity : quantitySold;
  const user = req.user._id;

  try {
    const _id = requireObjectId(itemId ?? itemRef, 'A valid item ID is required');
    if (!isPositiveQuantity(qty)) throw new HttpError(400, 'Quantity sold must be a positive whole number');
    if (!parseDateKey(date)) throw new HttpError(400, 'Sale date must be a valid calendar date in YYYY-MM-DD format');
    if (date > calendarKeyInZone(new Date(), resolveTimeZone(timeZone))) {
      throw new HttpError(400, 'Sale date cannot be in the future');
    }

    const result = await mongoose.connection.transaction(async session => {
      const item = await Item.findOneAndUpdate(
        { _id, user, currentStock: { $gte: qty } },
        { $inc: { currentStock: -qty } },
        { new: true, session }
      );

      if (!item) {
        const existing = await Item.findOne({ _id, user }).select('currentStock').session(session).lean();
        if (!existing) throw new HttpError(404, 'Item not found in your inventory');
        throw new HttpError(400, `Insufficient stock: only ${existing.currentStock ?? 0} unit(s) available`);
      }

      const sale = await new Sale({
        user,
        item: item._id,
        quantitySold: qty,
        unitPriceAtSale: Number.isFinite(item.unitPrice) ? item.unitPrice : 0,
        unitProfitAtSale: Number.isFinite(item.unitProfit) ? item.unitProfit : 0,
        date
      }).save({ session });
      return { sale, remainingStock: item.currentStock };
    });
    return res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
};
