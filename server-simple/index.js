// index.js - Serveur Express simplifié avec lowdb
require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const binanceClient = require('./services/binanceClient');
const agentOrdersRoute = require('./routes/agentOrders');
const delegationsRoute = require('./routes/delegations');
const agentsRoute = require('./routes/agents');
const { init: initDB } = require('./models/db');

const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Initialize database
(async () => {
  await initDB();
  console.log('✅ Database initialized');
})();

// Initialize Binance client
try {
  binanceClient.init({
    apiKey: process.env.BINANCE_API_KEY,
    apiSecret: process.env.BINANCE_API_SECRET,
    useTestnet: process.env.BINANCE_USE_TESTNET === 'true'
  });
  console.log(`✅ Binance client initialized (testnet: ${process.env.BINANCE_USE_TESTNET === 'true'})`);
} catch (error) {
  console.error('❌ Failed to initialize Binance client:', error.message);
  console.warn('⚠️  Server will start but Binance features will not work');
}

// Routes
app.use('/api', agentOrdersRoute);
app.use('/api', delegationsRoute);
app.use('/api', agentsRoute);

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    binance_initialized: binanceClient.isInitialized()
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🔐 Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;




