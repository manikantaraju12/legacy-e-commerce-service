const express = require('express');
const { initDb } = require('./models/db');
const ordersController = require('./controllers/orders');

function createApp() {
  const app = express();
  app.use(express.json());

  const recentPayloads = new Map();

  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/orders', ordersController);

  app.post('/process-data', (_req, res) => {
    const payloads = [];
    for (let index = 0; index < 2000; index += 1) {
      payloads.push({ index, payload: 'x'.repeat(1024) });
    }

    recentPayloads.set(Date.now(), payloads.length);
    if (recentPayloads.size > 100) {
      const oldestKey = recentPayloads.keys().next().value;
      recentPayloads.delete(oldestKey);
    }

    res.json({ processed: payloads.length, cacheSize: recentPayloads.size });
  });

  return app;
}

async function start() {
  await initDb();
  const app = createApp();
  const port = Number(process.env.PORT || 3000);
  return app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
  });
}

if (require.main === module) {
  start().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = { app: createApp(), createApp, start };
