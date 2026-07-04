const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      return;
    }
    const [key, ...rest] = trimmed.split('=');
    if (key && !Object.prototype.hasOwnProperty.call(process.env, key)) {
      process.env[key] = rest.join('=').replace(/^['"]|['"]$/g, '');
    }
  });
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://ecommerce:ecommerce@localhost:5432/ecommerce',
});

async function initDb(retries = 30, delayMs = 2000) {
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    const client = await pool.connect().catch(() => null);
    if (!client) {
      if (attempt === retries) {
        throw new Error('Unable to connect to the database');
      }
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      continue;
    }

    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS products (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          stock INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS orders (
          id SERIAL PRIMARY KEY,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS order_items (
          id SERIAL PRIMARY KEY,
          order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
          product_id INTEGER NOT NULL REFERENCES products(id),
          quantity INTEGER NOT NULL CHECK (quantity > 0)
        );
      `);

      const { rows } = await client.query('SELECT COUNT(*)::int AS count FROM products');
      if (rows[0].count === 0) {
        await client.query(`
          INSERT INTO products (name, stock) VALUES
            ('Keyboard', 100),
            ('Mouse', 50),
            ('Monitor', 20);
        `);
      }
      return;
    } finally {
      client.release();
    }
  }
}

module.exports = { pool, initDb };
