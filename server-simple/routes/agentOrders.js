// routes/agentOrders.js
const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const binance = require('../services/binanceClient');
const authAgent = require('../middleware/authAgent');
const { 
  computeAvailable, 
  findDelegation, 
  createOrderAudit,
  updateOrderAudit 
} = require('../utils/helpers');
const aiStrategy = require('../services/aiStrategy');

// Endpoint: POST /api/agents/:agentId/trade
// Body: { userId, symbol, side, type, quantity, price?, dryRun? }
router.post('/agents/:agentId/trade', authAgent, async (req, res) => {
  const agent = req.agent;
  const agentIdParam = req.params.agentId;

  // Ensure agent cannot act on another agentId
  if (String(agent.id) !== String(agentIdParam)) {
    return res.status(403).json({ 
      success: false,
      message: 'Agent mismatch' 
    });
  }

  const { userId, symbol, side, type, quantity, price, dryRun } = req.body;
  const requestId = uuidv4();

  try {
    // 1) Delegation check
    const delegation = await findDelegation(userId, agent.id);
    if (!delegation) {
      await createOrderAudit({ 
        user_id: userId, 
        agent_id: agent.id, 
        request_id: requestId, 
        order_payload: req.body, 
        status: 'rejected', 
        reason: 'no_delegation' 
      });
      return res.status(403).json({ 
        success: false,
        message: 'No delegation for this user' 
      });
    }

    // 2) Instrument restriction check
    if (delegation.instruments_allowed && delegation.instruments_allowed.length > 0) {
      if (!delegation.instruments_allowed.includes(symbol.toUpperCase())) {
        await createOrderAudit({ 
          user_id: userId, 
          agent_id: agent.id, 
          request_id: requestId, 
          order_payload: req.body, 
          status: 'rejected', 
          reason: 'instrument_not_allowed' 
        });
        return res.status(403).json({ 
          success: false,
          message: `Symbol ${symbol} is not allowed for this delegation` 
        });
      }
    }

    // 3) Estimate cost
    const lastPrice = await binance.getLastPrice(symbol);
    const priceUsed = (type && type.toUpperCase() === 'MARKET') ? lastPrice : (price || lastPrice);
    const estimatedCost = parseFloat(priceUsed) * parseFloat(quantity || 0);

    // 4) Funds check
    const accountInfo = await binance.getAccountInfo();
    const available = computeAvailable(accountInfo, symbol);

    if (side && side.toUpperCase() === 'BUY' && estimatedCost > available) {
      await createOrderAudit({ 
        user_id: userId, 
        agent_id: agent.id, 
        request_id: requestId, 
        order_payload: req.body, 
        estimated_cost: estimatedCost, 
        status: 'rejected', 
        reason: 'insufficient_funds' 
      });
      return res.status(400).json({ 
        success: false,
        message: 'Insufficient funds', 
        estimatedCost, 
        available 
      });
    }

    // 5) Check delegation limits
    if (delegation.max_order_amount && estimatedCost > delegation.max_order_amount) {
      await createOrderAudit({ 
        user_id: userId, 
        agent_id: agent.id, 
        request_id: requestId, 
        order_payload: req.body, 
        estimated_cost: estimatedCost, 
        status: 'rejected', 
        reason: 'exceeds_delegation_limit' 
      });
      return res.status(400).json({ 
        success: false,
        message: 'Order exceeds delegation limit' 
      });
    }

    // 6) Approval flow
    const approvalThreshold = delegation.require_approval_threshold || 
                              (delegation.daily_limit ? delegation.daily_limit * 0.5 : 0);
    
    if (delegation.require_approval && estimatedCost > approvalThreshold) {
      const audit = await createOrderAudit({ 
        user_id: userId, 
        agent_id: agent.id, 
        request_id: requestId, 
        order_payload: req.body, 
        estimated_cost: estimatedCost, 
        status: 'pending_approval',
        requires_approval: true
      });
      
      // Here you should trigger notification to the user (push/email) to approve
      // Integration point for notifications
      
      return res.status(202).json({ 
        success: true,
        message: 'Approval required', 
        auditId: audit.id,
        request_id: requestId,
        estimated_cost: estimatedCost
      });
    }

    // 7) If dryRun => just log and return
    if (dryRun) {
      const audit = await createOrderAudit({ 
        user_id: userId, 
        agent_id: agent.id, 
        request_id: requestId, 
        order_payload: req.body, 
        estimated_cost: estimatedCost, 
        status: 'dry_run' 
      });
      return res.json({ 
        success: true,
        dryRun: true, 
        estimatedCost, 
        available, 
        lastPrice, 
        audit 
      });
    }

    // 8) Place order
    const orderPayload = {
      symbol: symbol.toUpperCase(),
      side: side.toUpperCase(),
      type: (type || 'MARKET').toUpperCase(),
      quantity: quantity.toString(),
      price: type && type.toUpperCase() === 'LIMIT' ? priceUsed.toString() : undefined,
      timeInForce: type && type.toUpperCase() === 'LIMIT' ? 'GTC' : undefined
    };

    const result = await binance.placeOrder(orderPayload);
    
    const audit = await createOrderAudit({ 
      user_id: userId, 
      agent_id: agent.id, 
      request_id: requestId, 
      order_payload: orderPayload, 
      estimated_cost: estimatedCost, 
      result_payload: result, 
      status: 'placed',
      executed_at: new Date().toISOString()
    });

    // Optionally: send notification to user about order placed - integration point
    return res.json({ 
      success: true, 
      orderResult: result, 
      audit,
      request_id: requestId
    });
  } catch (err) {
    console.error('agentOrders error', err);
    await createOrderAudit({ 
      user_id: req.body.userId, 
      agent_id: req.agent?.id, 
      request_id: requestId, 
      order_payload: req.body, 
      status: 'failed', 
      reason: err.message 
    });
    return res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: err.message 
    });
  }
});

// Endpoint: POST /api/ai/propose -> propose an order (no execution)
router.post('/ai/propose', authAgent, async (req, res) => {
  const { symbol, interval, riskAmount } = req.body;
  
  if (!symbol) {
    return res.status(400).json({
      success: false,
      message: 'symbol is required'
    });
  }

  try {
    const proposal = await aiStrategy.proposeOrder(symbol, { interval, riskAmount });
    return res.json({ 
      success: true, 
      proposal 
    });
  } catch (err) {
    console.error('ai.propose error', err);
    return res.status(500).json({ 
      success: false,
      message: 'AI propose error', 
      error: err.message 
    });
  }
});

module.exports = router;




