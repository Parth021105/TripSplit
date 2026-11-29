/**
 * Converts integer paise (e.g. 1500000) to formatted currency string (e.g. ₹15,000.00).
 * @param {number} amountPaise
 * @param {string} [currency='INR']
 * @param {boolean} [showDecimals=false]
 * @returns {string}
 */
export function formatCurrency(amountPaise = 0, currency = 'INR', showDecimals = true) {
  const safePaise = Number.isFinite(Number(amountPaise)) ? Number(amountPaise) : 0;
  const rupees = safePaise / 100;
  const hasCents = safePaise % 100 !== 0;

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: showDecimals || hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(rupees);
}

/**
 * Converts user-entered rupee value (e.g. "150.50") into integer paise (15050).
 * @param {number|string} rupees
 * @returns {number}
 */
export function rupeesToPaise(rupees) {
  const parsed = Number(rupees);
  if (!Number.isFinite(parsed)) return 0;
  return Math.round(parsed * 100);
}

