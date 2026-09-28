// Never use truthiness or substring matching for values imported from Sheets.
export const parseSettled = value => value === true || value === 1 ||
  (typeof value === 'string' && ['true', 'settled', '1'].includes(value.trim().toLowerCase()));

export const isCarryForward = item => String(item.id).startsWith('carry-') && item.designNumber === 'BAL-FWD';
export const billedAmount = item => isCarryForward(item) ? 0 : Number(item.totalPrice ?? Number(item.pieces) * Number(item.price)) || 0;

/**
 * An order can ONLY be settled if it has a decided, positive price (> 0) and total price (> 0).
 * Orders with ₹0, empty price, or "Price not decided" MUST remain Unsettled until priced.
 */
export const canOrderBeSettled = item => {
  if (!item) return false;
  const pieces = Number(item.pieces) || 0;
  const price = item.price !== '' && item.price !== null && item.price !== undefined ? Number(item.price) : 0;
  const totalPrice = item.totalPrice !== '' && item.totalPrice !== null && item.totalPrice !== undefined 
    ? Number(item.totalPrice) 
    : (pieces * price);
  return price > 0 && totalPrice > 0;
};

export function validateSettlement(orders, clientName, selectedIds) {
  const ids = new Set(selectedIds);
  const selected = orders.filter(w => ids.has(w.id));
  if (!ids.size || selected.length !== ids.size || selected.some(w => w.clientName !== clientName || parseSettled(w.settled))) {
    throw new Error('Selection changed or contains another client. Reopen settlement and select again.');
  }
  if (selected.some(w => !canOrderBeSettled(w))) {
    throw new Error('Orders with ₹0 price or unpriced orders cannot be settled. Please set the price first.');
  }
  return selected;
}

// Reads may overlap. A write or newer read invalidates older responses.
export function createReadGate() {
  let generation = 0;
  return { begin: () => ++generation, invalidate: () => { generation++; }, current: token => token === generation };
}
