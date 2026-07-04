const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { fetch } = global;
const { initDb, pool } = require('../../src/models/db');
const { createApp } = require('../../src/server');

let server;
let baseUrl;

async function startServer() {
  await initDb();
  const app = createApp();
  server = app.listen(0);
  await once(server, 'listening');
  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
}

async function stopServer() {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
}

test.before(async () => {
  await startServer();
});

test.after(async () => {
  await stopServer();
  await pool.end();
});

test('concurrent checkout decrements stock correctly', async () => {
  await pool.query('DELETE FROM order_items');
  await pool.query('DELETE FROM orders');
  await pool.query('UPDATE products SET stock = 100 WHERE id = 1');

  const requests = Array.from({ length: 50 }, () => fetch(`${baseUrl}/orders`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ productId: 1, quantity: 1 })
  }));

  const responses = await Promise.all(requests);
  const bodies = await Promise.all(responses.map((response) => response.json()));
  const successCount = bodies.filter((body) => body.orderId).length;
  const failureCount = bodies.filter((body) => body.error).length;

  const { rows } = await pool.query('SELECT stock FROM products WHERE id = 1');
  assert.equal(successCount, 50);
  assert.equal(failureCount, 0);
  assert.equal(rows[0].stock, 50);
});

test('discount edge cases produce expected values', async () => {
  const response = await fetch(`${baseUrl}/orders`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ productId: 1, quantity: 1, discountRate: 0.5 })
  });
  const body = await response.json();
  assert.equal(body.finalAmount, 50);
});
