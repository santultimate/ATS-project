const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const Knex = require('knex');
const knexConfig = require('./knexfile');
const knex = Knex(knexConfig[process.env.NODE_ENV || 'development']);

const binance = require('./services/binanceClient');
const logger = require('./services/logger');

// Import routes
const agentsRoutes = require('./routes/agents');
const delegationsRoutes = require('./routes/delegations');
const agentOrdersRoutes = require('./routes/agentOrders');
const auditRoutes = require('./routes/audit');
const aiRoutes = require('./routes/ai');
const notificationsRoutes = require('./routes/notifications');
const balanceRoutes = require('./routes/balance');

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:4200',
  credentials: true,
}));

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
});

const agentLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 60, // Limit agent endpoints to 60 requests per minute
  message: 'Too many requests, please try again later.',
});

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Attach Knex to request
app.use((req, res, next) => {
  req.db = knex;
  next();
});

// Apply rate limiting
app.use('/api/', apiLimiter);
app.use('/api/agents/:agentId/trade', agentLimiter);

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    binance_initialized: binance.isInitialized(),
  });
});

// API routes
app.use('/api/agents', agentsRoutes);
app.use('/api/delegations', delegationsRoutes);
app.use('/api/agents', agentOrdersRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/balance', balanceRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

// Error handler
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
  });
});

// Initialize Binance client
if (process.env.BINANCE_API_KEY && process.env.BINANCE_API_SECRET) {
  const isTestnet = process.env.BINANCE_TESTNET === 'true';
  binance.init(
    process.env.BINANCE_API_KEY,
    process.env.BINANCE_API_SECRET,
    isTestnet
  );
  logger.info(`Binance client initialized (${isTestnet ? 'TESTNET' : 'PRODUCTION'})`);
} else {
  logger.warn('Binance credentials not found in environment variables');
}

// Start server
app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
  logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;

