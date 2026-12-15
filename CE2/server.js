const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const path = require('node:path');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const { HttpError } = errorHandler;

dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
app.disable('x-powered-by');

const configuredOrigins = (process.env.CLIENT_URL ?? '').split(',').map(origin => origin.trim()).filter(Boolean);
const allowedOrigins = new Set(['https://stockwise-nine-eta.vercel.app', ...configuredOrigins]);

app.use(
  cors({
    origin: (origin, callback) => {
      const localDevelopment = process.env.NODE_ENV !== 'production'
        && /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin);
      if (!origin || allowedOrigins.has(origin) || localDevelopment) {
        return callback(null, true);
      }
      return callback(new HttpError(403, 'Origin is not allowed'));
    }
  })
);

// Body Parser Middleware
app.use(express.json());

// Root Route for Render
app.get('/', (req, res) => {
  res.send('StockWise API is running on Render');
});

// Health Check Endpoint
app.get('/api/health', (req, res) => {
  res.set('Cache-Control', 'no-store');
  if (mongoose.connection.readyState !== 1) return res.status(503).json({ status: 'unavailable' });
  return res.json({ status: 'ok' });
});

// Mount Routes
const authRoutes = require('./routes/authRoutes');
const itemRoutes = require('./routes/itemRoutes');
const saleRoutes = require('./routes/saleRoutes');
const shipmentRoutes = require('./routes/shipmentRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const supplierRoutes = require('./routes/supplierRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/sales', saleRoutes);
app.use('/api/shipments', shipmentRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/suppliers', supplierRoutes);

app.use('/api', (req, res) => res.status(404).json({ message: 'API route not found' }));
app.use(errorHandler);

async function start() {
  const secret = process.env.JWT_SECRET?.trim();
  if (!process.env.MONGO_URI?.trim() || !secret || ['your_jwt_secret_key_here', 'replace_with_a_long_random_secret'].includes(secret)) {
    console.error('Set MONGO_URI and a private JWT_SECRET before starting StockWise.');
    process.exitCode = 1;
    return;
  }
  const proxyHops = Number(process.env.TRUST_PROXY_HOPS ?? (process.env.RENDER === 'true' ? 1 : 0));
  if (!Number.isSafeInteger(proxyHops) || proxyHops < 0) {
    console.error('TRUST_PROXY_HOPS must be a nonnegative integer.');
    process.exitCode = 1;
    return;
  }
  app.set('trust proxy', proxyHops);
  await connectDB();
  await Promise.all(Object.values(mongoose.models).map(model => model.init()));
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`StockWise API listening on port ${port}`));
}

start().catch(async error => {
  console.error('Could not initialize StockWise', error.name, error.code ?? '');
  process.exitCode = 1;
  await mongoose.disconnect();
});
