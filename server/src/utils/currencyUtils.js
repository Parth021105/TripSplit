/**
 * Integer-paise currency helpers.
 * All money values are stored and calculated in integer paise (1 INR = 100 paise)
 * to eliminate IEEE-754 floating-point precision errors.
 */

/**
 * Converts a rupee amount (e.g. 150.5 or "150.50") to integer paise (15050).
 * @param {number|string} amountRupees
 * @returns {number}
 */
export function rupeesToPaise(amountRupees) {
  const numeric = Number(amountRupees);
  if (!Number.isFinite(numeric)) {
    throw new Error('Invalid monetary amount');
  }
  return Math.round(numeric * 100);
}

/**
 * Converts integer paise (e.g. 15050) to rupees (150.5).
 * @param {number} amountPaise
 * @returns {number}
 */
export function paiseToRupees(amountPaise) {
  if (!Number.isInteger(amountPaise)) {
    throw new Error('Paise amount must be an integer');
  }
  return amountPaise / 100;
}

/**
 * Formats integer paise into a readable INR string (e.g. ₹15,000.00).
 * @param {number} amountPaise
 * @param {string} [currency='INR']
 * @returns {string}
 */
export function formatCurrencyFromPaise(amountPaise, currency = 'INR') {
  const rupees = paiseToRupees(amountPaise);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}

