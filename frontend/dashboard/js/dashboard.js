/** Existing dashboard session and inventory form handlers. */

(function () {
  'use strict';

  /* ================================================================
     CONSTANTS
     ================================================================ */
  var KEY_OWNER_NAME = 'loggedInOwnerName';
  var KEY_BIZ_NAME   = 'loggedInBusinessName';
  var KEY_EMAIL      = 'loggedInEmail';

  /* ================================================================
     SESSION CHECK
     ================================================================ */
  var ownerName = '';
  var bizName   = '';
  var email     = '';

  var token = '';
  try {
    token     = localStorage.getItem('token') || '';
    ownerName = localStorage.getItem(KEY_OWNER_NAME) || '';
    bizName   = localStorage.getItem(KEY_BIZ_NAME)   || '';
    email     = localStorage.getItem(KEY_EMAIL)      || '';
  } catch (err) {
    console.warn('[StockWise:dashboard] Could not read from localStorage.', err);
  }

  /* ── DOM: session-dependent elements ── */
  var noSessionSection = document.getElementById('no-session-section');
  var sidebar = document.getElementById('stockwise-sidebar');
  var navbarUserLabel  = document.getElementById('navbar-user-label');
  var dashboardContent = document.getElementById('dashboard-content');

  var displayName = ownerName || (token ? 'Operator' : '');

  if (token) {
    if (sidebar) {
      if (bizName) sidebar.dataset.storeName = bizName;
      sidebar.dataset.ownerName = ownerName;
      sidebar.dataset.email = email;
    }
    if (navbarUserLabel) navbarUserLabel.textContent = displayName;
    if (noSessionSection) noSessionSection.classList.remove('visible');
    if (dashboardContent) dashboardContent.hidden = false;
  } else {
    if (noSessionSection) noSessionSection.classList.add('visible');
    if (navbarUserLabel) navbarUserLabel.textContent = '';
    if (dashboardContent) dashboardContent.hidden = true;
  }

  /* ================================================================
     LOG OUT
     ================================================================ */
  var btnLogout = document.getElementById('btn-logout');
  if (btnLogout) {
    btnLogout.addEventListener('click', function () {
      try {
        localStorage.removeItem('token');
        localStorage.removeItem(KEY_OWNER_NAME);
        localStorage.removeItem(KEY_BIZ_NAME);
        localStorage.removeItem(KEY_EMAIL);
        localStorage.removeItem('inventory_items');
        localStorage.removeItem('sales_log');
      } catch (err) {
        console.warn('[StockWise:dashboard] Could not clear session.', err);
      }
      window.location.href = '/login/';
    });
  }

  /* ================================================================
     MODALS — ADD ITEM
     ================================================================ */
  var addItemModal     = document.getElementById('modal-add-item');
  var addItemForm      = document.getElementById('add-item-form');
  var addItemError     = document.getElementById('add-item-error');
  var btnOpenAddItem   = document.getElementById('btn-open-add-item');
  var btnCloseAddItem  = document.getElementById('btn-close-add-item');

  function openModal(modal) {
    if (modal) modal.classList.add('is-open');
  }
  function closeModal(modal) {
    if (modal) modal.classList.remove('is-open');
  }

  if (btnOpenAddItem) {
    btnOpenAddItem.addEventListener('click', function () {
      openModal(addItemModal);
      if (addItemForm) addItemForm.reset();
      if (addItemError) addItemError.textContent = '';
      window.dispatchEvent(new CustomEvent('stockwise:add-item-opened'));
    });
  }

  if (btnCloseAddItem) {
    btnCloseAddItem.addEventListener('click', function () {
      closeModal(addItemModal);
    });
  }

  if (addItemForm) {
    addItemForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (addItemError) addItemError.textContent = '';

      var submitBtn = addItemForm.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Saving...';
      }

      var result = await Items.createItem({
        name:         addItemForm.elements['item-name'].value,
        sku:          addItemForm.elements['item-sku'].value,
        currentStock: addItemForm.elements['item-stock'].value,
        leadTimeDays: addItemForm.elements['item-lead'].value,
        safetyStock:  addItemForm.elements['item-safety'].value,
        reorderQty:   addItemForm.elements['item-reorder-qty'].value,
        unitPrice:    addItemForm.elements['item-unit-price'] ? addItemForm.elements['item-unit-price'].value : 0,
        unitProfit:   addItemForm.elements['item-unit-profit'].value,
        expiryDate:   addItemForm.elements['item-expiry-date'] ? addItemForm.elements['item-expiry-date'].value : '',
        supplier:     addItemForm.elements['item-supplier']?.value ?? ''
      });

      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">add</span> Add Item';
      }

      if (!result.ok) {
        if (addItemError) addItemError.textContent = result.error;
        return;
      }

      closeModal(addItemModal);
      window.dispatchEvent(new CustomEvent('stockwise:data-updated'));
    });
  }

  /* ================================================================
     MODALS — LOG SALE
     ================================================================ */
  var logSaleModal     = document.getElementById('modal-log-sale');
  var logSaleForm      = document.getElementById('log-sale-form');
  var logSaleError     = document.getElementById('log-sale-error');
  var logSaleSelect    = document.getElementById('sale-item-id');
  var btnOpenLogSale   = document.getElementById('btn-open-log-sale');
  var btnCloseLogSale  = document.getElementById('btn-close-log-sale');

  window.addEventListener('stockwise:data-updated', function (event) {
    var itemId = event.detail && event.detail.deletedItemId;
    if (!itemId) return;
    Storage.forgetItem(itemId);
    if (!logSaleSelect) return;
    for (var option of logSaleSelect.options) {
      if (option.value === itemId) {
        if (option.selected) logSaleSelect.value = '';
        option.remove();
        break;
      }
    }
  });

  function populateItemSelect() {
    if (!logSaleSelect) return;
    var items = Storage.getItems();

    /* Keep the first disabled placeholder option */
    logSaleSelect.innerHTML = '<option value="" disabled selected>Select Item</option>';

    for (var i = 0; i < items.length; i++) {
      var opt = document.createElement('option');
      opt.value = items[i].id || items[i]._id;
      opt.textContent = items[i].name + ' (' + items[i].sku + ')';
      logSaleSelect.appendChild(opt);
    }
  }

  if (btnOpenLogSale) {
    btnOpenLogSale.addEventListener('click', function () {
      populateItemSelect();
      openModal(logSaleModal);
      if (logSaleForm) logSaleForm.reset();
      if (logSaleError) logSaleError.textContent = '';
      /* Pre-fill date to today */
      var dateInput = logSaleForm ? logSaleForm.elements['sale-date'] : null;
      if (dateInput) dateInput.value = Storage.todayDateString();
    });
  }

  if (btnCloseLogSale) {
    btnCloseLogSale.addEventListener('click', function () {
      closeModal(logSaleModal);
    });
  }

  if (logSaleForm) {
    logSaleForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (logSaleError) logSaleError.textContent = '';

      var submitBtn = logSaleForm.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Logging...';
      }

      var result = await Sales.logSale(
        logSaleForm.elements['sale-item-id'].value,
        logSaleForm.elements['sale-qty'].value,
        logSaleForm.elements['sale-date'].value
      );

      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">add_shopping_cart</span> Log Sale';
      }

      if (!result.ok) {
        if (logSaleError) logSaleError.textContent = result.error;
        return;
      }

      closeModal(logSaleModal);
      window.dispatchEvent(new CustomEvent('stockwise:data-updated'));
    });
  }

  /* ── Close modal on backdrop click ── */
  [addItemModal, logSaleModal].forEach(function (modal) {
    if (!modal) return;
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal(modal);
    });
  });

  /* ── Close modal on Escape key ── */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeModal(addItemModal);
      closeModal(logSaleModal);
    }
  });

  /* ================================================================
     BACKEND SYNC
     ================================================================ */
  async function initDashboard() {
    if (!token) return;
    try {
      // Keep the item picker ready while the React dashboard loads its summary.
      await Storage.fetchItems();
    } catch {
      // The picker can still show its cached items if the API is unavailable.
    }
  }

  initDashboard();

})();
