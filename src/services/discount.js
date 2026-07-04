function calculateDiscount(totalAmount, discountRate = 0) {
  if (typeof totalAmount !== 'number' || Number.isNaN(totalAmount)) {
    throw new TypeError('totalAmount must be a number');
  }

  if (typeof discountRate !== 'number' || Number.isNaN(discountRate)) {
    throw new TypeError('discountRate must be a number');
  }

  if (totalAmount < 0) {
    return 0;
  }

  const normalizedRate = Math.max(0, Math.min(1, discountRate));
  const discountedTotal = totalAmount * (1 - normalizedRate);
  return Math.max(0, discountedTotal);
}

module.exports = { calculateDiscount };
