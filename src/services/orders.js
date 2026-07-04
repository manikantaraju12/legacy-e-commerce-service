const { pool } = require('../models/db');
const { decrementInventoryAtomically } = require('./inventory');
const { calculateDiscount } = require('./discount');

async function createOrder({ productId, quantity = 1, discountRate = 0 }) {
  if (!Number.isInteger(productId) || productId <= 0 || !Number.isInteger(quantity) || quantity <= 0) {
    return { statusCode: 400, error: 'Invalid order payload' };
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const inventoryResult = await decrementInventoryAtomically(productId, quantity, client);
    if (!inventoryResult.success) {
      await client.query('ROLLBACK');
      return { statusCode: inventoryResult.statusCode || 400, error: inventoryResult.reason };
    }

    const orderResult = await client.query('INSERT INTO orders DEFAULT VALUES RETURNING id');
    const orderId = orderResult.rows[0].id;
    await client.query('INSERT INTO order_items (order_id, product_id, quantity) VALUES ($1, $2, $3)', [orderId, productId, quantity]);
    await client.query('COMMIT');

    const totalAmount = quantity * 100;
    const finalAmount = calculateDiscount(totalAmount, discountRate);
    return { statusCode: 201, orderId, totalAmount, finalAmount };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { createOrder };
