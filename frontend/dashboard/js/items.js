/**
 * StockWise — items.js
 * ====================
 * Item CRUD logic. Delegates persistence and API communication
 * to Storage (storage.js).
 *
 * Exports: Items namespace
 */

var Items = (function () {
  'use strict';

  /* ----------------------------------------------------------------
     createItem(formData)
     ----------------------------------------------------------------
     Validates required fields, calls Storage.addItem(), and returns
     the created item or an error message.
     ---------------------------------------------------------------- */
  async function createItem(formData) {

    /* ── 1. Validate name ── */
    var name = (formData.name || '').trim();
    if (!name) {
      return { ok: false, error: 'Item name is required.' };
    }

    /* ── 2. Validate SKU ── */
    var sku = (formData.sku || '').trim();
    if (!sku) {
      return { ok: false, error: 'SKU is required.' };
    }

    /* ── 3. Validate currentStock ── */
    var currentStock = Number(formData.currentStock);
    if (formData.currentStock === '' || formData.currentStock === undefined || isNaN(currentStock)) {
      return { ok: false, error: 'Starting stock must be a number.' };
    }
    if (currentStock < 0) {
      return { ok: false, error: 'Starting stock cannot be negative.' };
    }

    /* ── 4. Validate leadTimeDays ── */
    var leadTimeDays = Number(formData.leadTimeDays);
    if (formData.leadTimeDays === '' || formData.leadTimeDays === undefined || isNaN(leadTimeDays)) {
      return { ok: false, error: 'Lead time must be a number.' };
    }
    if (leadTimeDays < 0) {
      return { ok: false, error: 'Lead time cannot be negative.' };
    }

    /* ── 5. Validate safetyStock ── */
    var safetyStock = Number(formData.safetyStock);
    if (formData.safetyStock === '' || formData.safetyStock === undefined || isNaN(safetyStock)) {
      return { ok: false, error: 'Safety stock must be a number.' };
    }
    if (safetyStock < 0) {
      return { ok: false, error: 'Safety stock cannot be negative.' };
    }

    /* ── 6. Optional reorder quantity, unit price, profit, and expiry date ── */
    var reorderQty = Number(formData.reorderQty) || 0;
    var unitPrice = Number(formData.unitPrice) || 0;
    if (unitPrice < 0) {
      return { ok: false, error: 'Unit price cannot be negative.' };
    }
    var unitProfit = Number(formData.unitProfit) || 0;
    if (unitProfit < 0) {
      return { ok: false, error: 'Profit per unit cannot be negative.' };
    }
    var expiryDate = formData.expiryDate ? formData.expiryDate : null;

    /* ── 7. Build and persist via Storage API ── */
    try {
      var item = await Storage.addItem({
        name:         name,
        sku:          sku,
        currentStock: currentStock,
        leadTimeDays: leadTimeDays,
        safetyStock:  safetyStock,
        reorderQty:   reorderQty,
        unitPrice:    unitPrice,
        unitProfit:   unitProfit,
        expiryDate:   expiryDate,
        supplier:     formData.supplier || null
      });

      return { ok: true, item: item };
    } catch (err) {
      return { ok: false, error: err.message || 'Failed to save item to server.' };
    }
  }

  /* ----------------------------------------------------------------
     Public API
     ---------------------------------------------------------------- */
  return {
    createItem: createItem
  };

})();

if (Object.freeze) Object.freeze(Items);
