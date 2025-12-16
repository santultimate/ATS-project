const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const binance = require('../services/binanceClient');
const Delegation = require('../models/Delegation');
const OrderAudit = require('../models/OrderAudit');
const DailyLimit = require('../models/DailyLimit');
const Notification = require('../models/Notification');
const authAgent = require('../middleware/authAgent');
const validateOrder = require('../middleware/validateOrder');
const logger = require('../services/logger');

/**
 * Helper function to compute available balance for a symbol
 * @param {Object} account - Binance account info
 * @param {string} symbol - Trading pair (e.g., 'BTCUSDT')
 * @returns {number} Available balance in quote currency
 */
function computeAvailable(account, symbol) {
  // Extract quote currency (e.g., 'USDT' from 'BTCUSDT')
  const quoteCurrency = symbol.replace(/^[A-Z]+/, '').replace(/[A-Z]+$/, '');
  
  // Try common quote currencies
  const possibleQuotes = ['USDT', 'BUSD', 'USDC', 'BTC', 'ETH'];
  let quote = null;
  
  for (const q of possibleQuotes) {
    if (symbol.endsWith(q)) {
      quote = q;
      break;
    }
  }
  
  if (!quote) {
    // Fallback: assume last 4 chars are quote currency
    quote = symbol.slice(-4);
  }
  
  const balance = account.balances.find(b => b.asset === quote);
  return balance ? parseFloat(balance.free) : 0;
}

/**
 * Helper function to trigger approval notification
 */
async function triggerApprovalToUser(userId, auditId) {
  try {
    const audit = await OrderAudit.findById(auditId);
    if (audit) {
      await Notification.create({
        user_id: userId,
        type: 'approval_required',
        title: 'Order Approval Required',
        message: `An order requires your approval. Order ID: ${audit.request_id}`,
        metadata: {
          audit_id: auditId,
          request_id: audit.request_id,
          estimated_cost: audit.estimated_cost,
        },
      });
      logger.info(`Approval notification sent to user ${userId} for audit ${auditId}`);
    }
  } catch (error) {
    logger.error('Error sending approval notification:', error);
  }
}

/**
 * Helper function to notify user of placed order
 */
async function notifyUserOrderPlaced(userId, orderResult) {
  try {
    await Notification.create({
      user_id: userId,
      type: 'order_placed',
      title: 'Order Executed',
      message: `Order ${orderResult.orderId} has been executed successfully`,
      metadata: {
        order_id: orderResult.orderId,
        symbol: orderResult.symbol,
        side: orderResult.side,
        executed_price: orderResult.price,
      },
    });
  } catch (error) {
    logger.error('Error sending order notification:', error);
  }
}

/**
 * POST /api/agents/:agentId/trade
 * Place an order (requires agent authentication)
 */
router.post('/:agentId/trade', authAgent, validateOrder, async (req, res) => {
  const { agent } = req;
  const agentId = parseInt(req.params.agentId);
  
  // Verify agent ID matches authenticated agent
  if (agent.id !== agentId) {
    return res.status(403).json({
      success: false,
      message: 'Agent ID mismatch',
    });
  }

  const {
    userId,
    symbol,
    side,
    type,
    quantity,
    price,
  } = req.body;

  const requestId = uuidv4();

  try {
    // 1) Check delegation
    const delegation = await Delegation.findActive(userId, agent.id);
    if (!delegation) {
      await OrderAudit.create({
        user_id: userId,
        agent_id: agent.id,
        request_id: requestId,
        order_payload: req.body,
        status: 'rejected',
        reason: 'no_active_delegation',
      });
      
      return res.status(403).json({
        success: false,
        message: 'No active delegation found for this user-agent pair',
      });
    }

    // 2) Check instrument restriction
    if (delegation.instruments_allowed && delegation.instruments_allowed.length > 0) {
      if (!delegation.instruments_allowed.includes(symbol.toUpperCase())) {
        await OrderAudit.create({
          user_id: userId,
          agent_id: agent.id,
          request_id: requestId,
          order_payload: req.body,
          status: 'rejected',
          reason: 'instrument_not_allowed',
        });
        
        return res.status(403).json({
          success: false,
          message: `Symbol ${symbol} is not allowed for this delegation`,
        });
      }
    }

    // 3) Get last price and compute estimated cost
    const lastPrice = await binance.getLastPrice(symbol);
    const priceUsed = (type === 'MARKET') ? lastPrice : parseFloat(price);
    const estimatedCost = priceUsed * parseFloat(quantity);

    // 4) Check max order amount
    if (estimatedCost > delegation.max_order_amount) {
      await OrderAudit.create({
        user_id: userId,
        agent_id: agent.id,
        request_id: requestId,
        order_payload: req.body,
        estimated_cost: estimatedCost,
        status: 'rejected',
        reason: 'exceeds_max_order_amount',
      });
      
      return res.status(400).json({
        success: false,
        message: `Order amount (${estimatedCost}) exceeds max_order_amount (${delegation.max_order_amount})`,
      });
    }

    // 5) Check daily limit
    const dailyLimitCheck = await DailyLimit.checkLimit(
      userId,
      agent.id,
      delegation.daily_limit,
      estimatedCost
    );

    if (dailyLimitCheck.exceeded) {
      await OrderAudit.create({
        user_id: userId,
        agent_id: agent.id,
        request_id: requestId,
        order_payload: req.body,
        estimated_cost: estimatedCost,
        status: 'rejected',
        reason: 'daily_limit_exceeded',
      });
      
      return res.status(400).json({
        success: false,
        message: `Daily limit exceeded. Used: ${dailyLimitCheck.current}, Limit: ${delegation.daily_limit}`,
      });
    }

    // 6) Check funds (for BUY orders)
    if (side === 'BUY') {
      const account = await binance.getAccountInfo();
      const available = computeAvailable(account, symbol);
      
      if (estimatedCost > available) {
        await OrderAudit.create({
          user_id: userId,
          agent_id: agent.id,
          request_id: requestId,
          order_payload: req.body,
          estimated_cost: estimatedCost,
          status: 'rejected',
          reason: 'insufficient_funds',
        });
        
        return res.status(400).json({
          success: false,
          message: `Insufficient funds. Available: ${available}, Required: ${estimatedCost}`,
        });
      }
    }

    // 7) Check if approval is required
    const approvalThreshold = delegation.daily_limit * delegation.require_approval_threshold;
    const requiresApproval = estimatedCost > approvalThreshold && !delegation.auto_execute;

    if (requiresApproval) {
      const audit = await OrderAudit.create({
        user_id: userId,
        agent_id: agent.id,
        request_id: requestId,
        order_payload: req.body,
        estimated_cost: estimatedCost,
        status: 'pending_approval',
        reason: 'approval_required',
        requires_approval: true,
      });

      await triggerApprovalToUser(userId, audit.id);
      
      return res.status(202).json({
        success: true,
        message: 'Approval required',
        data: {
          audit_id: audit.id,
          request_id: requestId,
          estimated_cost: estimatedCost,
          requires_approval: true,
        },
      });
    }

    // 8) Place order
    try {
      const orderResult = await binance.placeOrder({
        symbol: symbol.toUpperCase(),
        side: side.toUpperCase(),
        type: type.toUpperCase(),
        quantity: quantity.toString(),
        price: type === 'LIMIT' ? priceUsed.toString() : undefined,
        timeInForce: type === 'LIMIT' ? 'GTC' : undefined,
      });

      // Update daily limit
      await DailyLimit.getOrCreateToday(userId, agent.id, delegation.id);
      await DailyLimit.incrementUsage(userId, agent.id, estimatedCost);

      // Create audit entry
      await OrderAudit.create({
        user_id: userId,
        agent_id: agent.id,
        request_id: requestId,
        order_payload: req.body,
        result_payload: orderResult,
        estimated_cost: estimatedCost,
        status: 'placed',
        executed_at: new Date(),
      });

      await notifyUserOrderPlaced(userId, orderResult);

      logger.info(`Order placed successfully: ${requestId} -> ${orderResult.orderId}`);

      return res.json({
        success: true,
        data: {
          request_id: requestId,
          order_result: orderResult,
          estimated_cost: estimatedCost,
        },
      });
    } catch (orderError) {
      logger.error(`Error placing order ${requestId}:`, orderError);
      
      await OrderAudit.create({
        user_id: userId,
        agent_id: agent.id,
        request_id: requestId,
        order_payload: req.body,
        estimated_cost: estimatedCost,
        status: 'failed',
        reason: orderError.message || 'broker_error',
      });

      return res.status(500).json({
        success: false,
        message: 'Broker error',
        error: orderError.message,
      });
    }
  } catch (error) {
    logger.error(`Error processing trade request ${requestId}:`, error);
    
    await OrderAudit.create({
      user_id: userId,
      agent_id: agent.id,
      request_id: requestId,
      order_payload: req.body,
      status: 'failed',
      reason: error.message || 'internal_error',
    });

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
});

module.exports = router;

