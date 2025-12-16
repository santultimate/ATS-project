const express = require('express');
const router = express.Router();
const OrderAudit = require('../models/OrderAudit');
const Delegation = require('../models/Delegation');
const DailyLimit = require('../models/DailyLimit');
const Notification = require('../models/Notification');
const binance = require('../services/binanceClient');
const logger = require('../services/logger');

/**
 * GET /api/audit
 * Get audit logs for a user (query param: userId)
 */
router.get('/', async (req, res) => {
  try {
    const userId = parseInt(req.query.userId);
    const limit = parseInt(req.query.limit) || 100;
    const offset = parseInt(req.query.offset) || 0;
    const status = req.query.status;

    if (!userId || isNaN(userId)) {
      return res.status(400).json({
        success: false,
        message: 'userId query parameter is required',
      });
    }

    const audits = await OrderAudit.findByUserId(userId, {
      limit,
      offset,
      status,
    });

    res.json({
      success: true,
      data: audits,
      pagination: {
        limit,
        offset,
        count: audits.length,
      },
    });
  } catch (error) {
    logger.error('Error getting audit logs:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting audit logs',
    });
  }
});

/**
 * GET /api/audit/pending-approvals
 * Get pending approvals for a user (query param: userId)
 */
router.get('/pending-approvals', async (req, res) => {
  try {
    const userId = parseInt(req.query.userId);

    if (!userId || isNaN(userId)) {
      return res.status(400).json({
        success: false,
        message: 'userId query parameter is required',
      });
    }

    const pending = await OrderAudit.findPendingApprovals(userId);

    res.json({
      success: true,
      data: pending,
    });
  } catch (error) {
    logger.error('Error getting pending approvals:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting pending approvals',
    });
  }
});

/**
 * GET /api/audit/:id
 * Get audit entry by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const audit = await OrderAudit.findById(parseInt(req.params.id));
    
    if (!audit) {
      return res.status(404).json({
        success: false,
        message: 'Audit entry not found',
      });
    }
    
    res.json({
      success: true,
      data: audit,
    });
  } catch (error) {
    logger.error('Error getting audit entry:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting audit entry',
    });
  }
});

/**
 * POST /api/audit/:id/approve
 * Approve a pending order
 */
router.post('/:id/approve', async (req, res) => {
  try {
    const auditId = parseInt(req.params.id);
    const { approved, userId } = req.body;

    if (typeof approved !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'approved must be a boolean',
      });
    }

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'userId is required',
      });
    }

    const audit = await OrderAudit.findById(auditId);
    
    if (!audit) {
      return res.status(404).json({
        success: false,
        message: 'Audit entry not found',
      });
    }

    if (audit.user_id !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    if (audit.status !== 'pending_approval') {
      return res.status(400).json({
        success: false,
        message: 'Order is not pending approval',
      });
    }

    if (!approved) {
      // Reject the order
      await OrderAudit.update(audit.request_id, {
        status: 'rejected',
        reason: 'rejected_by_user',
        approved_by_user: false,
      });

      return res.json({
        success: true,
        message: 'Order rejected',
      });
    }

    // Approve and execute the order
    await OrderAudit.update(audit.request_id, {
      status: 'approved',
      approved_by_user: true,
    });

    // Execute the approved order
    try {
      const orderPayload = typeof audit.order_payload === 'string' 
        ? JSON.parse(audit.order_payload) 
        : audit.order_payload;

      const { symbol, side, type, quantity, price } = orderPayload;

      // Re-validate delegation (in case it was revoked)
      const delegation = await Delegation.findActive(userId, audit.agent_id);
      if (!delegation) {
        await OrderAudit.update(audit.request_id, {
          status: 'rejected',
          reason: 'delegation_revoked',
        });
        return res.status(403).json({
          success: false,
          message: 'Delegation has been revoked',
        });
      }

      // Re-check daily limit
      const dailyLimitCheck = await DailyLimit.checkLimit(
        userId,
        audit.agent_id,
        delegation.daily_limit,
        audit.estimated_cost
      );

      if (dailyLimitCheck.exceeded) {
        await OrderAudit.update(audit.request_id, {
          status: 'rejected',
          reason: 'daily_limit_exceeded_after_approval',
        });
        return res.status(400).json({
          success: false,
          message: 'Daily limit exceeded',
        });
      }

      // Place the order
      const orderResult = await binance.placeOrder({
        symbol: symbol.toUpperCase(),
        side: side.toUpperCase(),
        type: type.toUpperCase(),
        quantity: quantity.toString(),
        price: type === 'LIMIT' ? price.toString() : undefined,
        timeInForce: type === 'LIMIT' ? 'GTC' : undefined,
      });

      // Update daily limit
      await DailyLimit.getOrCreateToday(userId, audit.agent_id, delegation.id);
      await DailyLimit.incrementUsage(userId, audit.agent_id, audit.estimated_cost);

      // Update audit with result
      await OrderAudit.update(audit.request_id, {
        status: 'placed',
        result_payload: orderResult,
        executed_at: new Date(),
      });

      // Notify user
      await Notification.create({
        user_id: userId,
        type: 'order_placed',
        title: 'Order Executed',
        message: `Approved order ${orderResult.orderId} has been executed successfully`,
        metadata: {
          order_id: orderResult.orderId,
          symbol: orderResult.symbol,
          side: orderResult.side,
          request_id: audit.request_id,
        },
      });

      logger.info(`Approved order executed: ${audit.request_id} -> ${orderResult.orderId}`);

      return res.json({
        success: true,
        message: 'Order approved and executed successfully',
        data: {
          audit_id: auditId,
          request_id: audit.request_id,
          order_result: orderResult,
        },
      });
    } catch (execError) {
      logger.error(`Error executing approved order ${audit.request_id}:`, execError);
      
      await OrderAudit.update(audit.request_id, {
        status: 'failed',
        reason: `execution_error: ${execError.message}`,
      });

      await Notification.create({
        user_id: userId,
        type: 'error',
        title: 'Order Execution Failed',
        message: `Failed to execute approved order: ${execError.message}`,
        metadata: {
          request_id: audit.request_id,
          error: execError.message,
        },
      });

      return res.status(500).json({
        success: false,
        message: 'Order approved but execution failed',
        error: execError.message,
      });
    }
  } catch (error) {
    logger.error('Error approving order:', error);
    res.status(500).json({
      success: false,
      message: 'Error approving order',
    });
  }
});

module.exports = router;

