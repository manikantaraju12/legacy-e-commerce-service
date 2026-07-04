const express = require('express');
const { pool } = require('../models/db');
const { createOrder } = require('../services/orders');

const router = express.Router();

router.post('/', async (req, res) => {
  const { productId, quantity = 1, discountRate = 0 } = req.body;
  const result = await createOrder({ productId, quantity, discountRate });

  if (result.statusCode !== 201) {
    return res.status(result.statusCode).json({ error: result.error });
  }

  return res.status(201).json(result);
});

router.get('/', async (_req, res) => {
  const { rows } = await pool.query(`
    SELECT o.id AS order_id, o.created_at, oi.product_id, oi.quantity, p.name AS product_name
    FROM orders o
    LEFT JOIN order_items oi ON oi.order_id = o.id
    LEFT JOIN products p ON p.id = oi.product_id
    ORDER BY o.id, oi.id
  `);

  const orders = [];
  const byOrderId = new Map();

  for (const row of rows) {
    if (!byOrderId.has(row.order_id)) {
      byOrderId.set(row.order_id, { id: row.order_id, createdAt: row.created_at, items: [] });
      orders.push(byOrderId.get(row.order_id));
    }
    if (row.product_id) {
      byOrderId.get(row.order_id).items.push({ productId: row.product_id, productName: row.product_name, quantity: row.quantity });
    }
  }

  res.json(orders);
});

module.exports = router;
