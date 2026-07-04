const { pool } = require('../models/db');

async function decrementInventoryAtomically(productId, quantity, client = null) {
  const dbClient = client || await pool.connect();
  const shouldManageTransaction = !client;

  try {
    if (shouldManageTransaction) {
      await dbClient.query('BEGIN');
    }

    const { rows } = await dbClient.query(
      'SELECT stock FROM products WHERE id = $1 FOR UPDATE',
      [productId]
    );

    if (rows.length === 0) {
      if (shouldManageTransaction) {
        await dbClient.query('ROLLBACK');
      }
      return { success: false, reason: 'product-not-found' };
    }

    const currentStock = rows[0].stock;
    if (currentStock < quantity) {
      if (shouldManageTransaction) {
        await dbClient.query('ROLLBACK');
      }
      return { success: false, reason: 'out-of-stock' };
    }

    await dbClient.query('UPDATE products SET stock = stock - $1 WHERE id = $2', [quantity, productId]);
    if (shouldManageTransaction) {
      await dbClient.query('COMMIT');
    }
    return { success: true };
  } catch (error) {
    if (shouldManageTransaction) {
      await dbClient.query('ROLLBACK').catch(() => {});
    }
    throw error;
  } finally {
    if (shouldManageTransaction) {
      dbClient.release();
    }
  }
}

module.exports = { decrementInventoryAtomically };
