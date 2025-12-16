const express = require('express');
const router = express.Router();
const binance = require('../services/binanceClient');
const logger = require('../services/logger');

/**
 * GET /api/balance
 * Get account balance information
 */
router.get('/', async (req, res) => {
  try {
    if (!binance.isInitialized()) {
      return res.status(503).json({
        success: false,
        message: 'Binance client not initialized. Please configure BINANCE_API_KEY and BINANCE_API_SECRET in .env',
      });
    }

    const account = await binance.getAccountInfo();
    
    // Filter out zero balances and format
    const balances = account.balances
      .filter(b => parseFloat(b.free) > 0 || parseFloat(b.locked) > 0)
      .map(b => ({
        asset: b.asset,
        free: parseFloat(b.free),
        locked: parseFloat(b.locked),
        total: parseFloat(b.free) + parseFloat(b.locked),
      }));

    res.json({
      success: true,
      data: {
        balances,
        total_assets: balances.length,
      },
    });
  } catch (error) {
    logger.error('Error getting balance:', error);
    
    // Provide helpful error message for invalid API key
    if (error.message && error.message.includes('API-key format invalid')) {
      return res.status(400).json({
        success: false,
        message: 'Binance API keys are invalid or not configured. Please check your BINANCE_API_KEY and BINANCE_API_SECRET in backend/.env',
        error: 'Invalid Binance API credentials',
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Error getting balance',
      error: error.message,
    });
  }
});

/**
 * GET /api/balance/:asset
 * Get balance for a specific asset
 */
router.get('/:asset', async (req, res) => {
  try {
    if (!binance.isInitialized()) {
      return res.status(503).json({
        success: false,
        message: 'Binance client not initialized',
      });
    }

    const balance = await binance.getAvailableBalance(req.params.asset.toUpperCase());
    
    res.json({
      success: true,
      data: {
        asset: req.params.asset.toUpperCase(),
        available: balance,
      },
    });
  } catch (error) {
    logger.error(`Error getting balance for ${req.params.asset}:`, error);
    res.status(500).json({
      success: false,
      message: 'Error getting balance',
      error: error.message,
    });
  }
});

module.exports = router;

