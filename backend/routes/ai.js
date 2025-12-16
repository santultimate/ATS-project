const express = require('express');
const router = express.Router();
const aiStrategy = require('../services/aiStrategy');
const binance = require('../services/binanceClient');
const Delegation = require('../models/Delegation');
const OrderAudit = require('../models/OrderAudit');
const DailyLimit = require('../models/DailyLimit');
const logger = require('../services/logger');

/**
 * POST /api/ai/propose
 * Get AI proposal for an order
 * Body: { userId, agentId, symbol, options? }
 */
router.post('/propose', async (req, res) => {
  try {
    const { userId, agentId, symbol, options = {} } = req.body;

    if (!userId || !agentId || !symbol) {
      return res.status(400).json({
        success: false,
        message: 'userId, agentId, and symbol are required',
      });
    }

    // Check delegation exists
    const delegation = await Delegation.findActive(userId, agentId);
    if (!delegation) {
      return res.status(403).json({
        success: false,
        message: 'No active delegation found',
      });
    }

    // Check instrument restriction
    if (delegation.instruments_allowed && delegation.instruments_allowed.length > 0) {
      if (!delegation.instruments_allowed.includes(symbol.toUpperCase())) {
        return res.status(403).json({
          success: false,
          message: `Symbol ${symbol} is not allowed for this delegation`,
        });
      }
    }

    // Get AI proposal
    const proposal = await aiStrategy.proposeOrder(symbol.toUpperCase(), options);

    // If proposal is not HOLD, calculate suggested quantity based on available balance
    if (proposal.action !== 'HOLD' && proposal.confidence >= (options.minConfidence || 0.6)) {
      try {
        const account = await binance.getAccountInfo();
        const lastPrice = await binance.getLastPrice(symbol.toUpperCase());
        
        // Calculate available balance in quote currency
        const quoteCurrency = symbol.replace(/^[A-Z]+/, '').replace(/[A-Z]+$/, '');
        const possibleQuotes = ['USDT', 'BUSD', 'USDC', 'BTC', 'ETH'];
        let quote = null;
        
        for (const q of possibleQuotes) {
          if (symbol.endsWith(q)) {
            quote = q;
            break;
          }
        }
        
        if (!quote) {
          quote = symbol.slice(-4);
        }

        const balance = account.balances.find(b => b.asset === quote);
        const available = balance ? parseFloat(balance.free) : 0;

        // Suggest using a percentage of available balance (e.g., 10% for BUY)
        // Or use max_order_amount from delegation
        const maxAmount = Math.min(
          available * 0.1, // 10% of available balance
          delegation.max_order_amount
        );

        // Calculate quantity
        if (proposal.action === 'BUY') {
          proposal.suggestedQty = (maxAmount / lastPrice).toFixed(8);
          proposal.suggestedAmount = maxAmount;
        } else {
          // For SELL, check base currency balance
          const baseCurrency = symbol.replace(quote, '');
          const baseBalance = account.balances.find(b => b.asset === baseCurrency);
          const baseAvailable = baseBalance ? parseFloat(baseBalance.free) : 0;
          proposal.suggestedQty = Math.min(baseAvailable * 0.1, maxAmount / lastPrice).toFixed(8);
          proposal.suggestedAmount = parseFloat(proposal.suggestedQty) * lastPrice;
        }

        proposal.availableBalance = available;
        proposal.currentPrice = lastPrice;
      } catch (error) {
        logger.warn(`Error calculating suggested quantity: ${error.message}`);
        // Continue without suggested quantity
      }
    }

    res.json({
      success: true,
      data: proposal,
    });
  } catch (error) {
    logger.error('Error getting AI proposal:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting AI proposal',
      error: error.message,
    });
  }
});

/**
 * POST /api/ai/propose-multiple
 * Get AI proposals for multiple symbols
 * Body: { userId, agentId, symbols: [], options? }
 */
router.post('/propose-multiple', async (req, res) => {
  try {
    const { userId, agentId, symbols, options = {} } = req.body;

    if (!userId || !agentId || !Array.isArray(symbols) || symbols.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'userId, agentId, and symbols array are required',
      });
    }

    // Check delegation exists
    const delegation = await Delegation.findActive(userId, agentId);
    if (!delegation) {
      return res.status(403).json({
        success: false,
        message: 'No active delegation found',
      });
    }

    // Filter symbols by allowed instruments
    let allowedSymbols = symbols;
    if (delegation.instruments_allowed && delegation.instruments_allowed.length > 0) {
      allowedSymbols = symbols.filter(s => 
        delegation.instruments_allowed.includes(s.toUpperCase())
      );
    }

    // Get proposals for all symbols
    const proposals = await Promise.all(
      allowedSymbols.map(symbol => 
        aiStrategy.proposeOrder(symbol.toUpperCase(), options)
      )
    );

    // Filter and sort by confidence
    const validProposals = proposals
      .filter(p => p.action !== 'HOLD' && p.confidence >= (options.minConfidence || 0.6))
      .sort((a, b) => b.confidence - a.confidence);

    res.json({
      success: true,
      data: validProposals,
      count: validProposals.length,
    });
  } catch (error) {
    logger.error('Error getting multiple AI proposals:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting AI proposals',
      error: error.message,
    });
  }
});

module.exports = router;

