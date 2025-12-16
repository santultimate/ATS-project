const express = require('express');
const router = express.Router();
const Delegation = require('../models/Delegation');
const Agent = require('../models/Agent');
const User = require('../models/User');
const logger = require('../services/logger');

/**
 * GET /api/delegations
 * Get delegations for a user (query param: userId)
 */
router.get('/', async (req, res) => {
  try {
    const userId = parseInt(req.query.userId);
    
    if (!userId || isNaN(userId)) {
      return res.status(400).json({
        success: false,
        message: 'userId query parameter is required',
      });
    }

    // Verify user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const delegations = await Delegation.findByUserId(userId);
    
    res.json({
      success: true,
      data: delegations,
    });
  } catch (error) {
    logger.error('Error getting delegations:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting delegations',
    });
  }
});

/**
 * POST /api/delegations
 * Create a new delegation
 */
router.post('/', async (req, res) => {
  try {
    const {
      user_id,
      agent_id,
      scope = 'spot:trade',
      max_order_amount = 1000,
      daily_limit = 10000,
      instruments_allowed = [],
      auto_execute = false,
      require_approval_threshold = 0.5,
      valid_to = null,
    } = req.body;

    // Validate required fields
    if (!user_id || !agent_id) {
      return res.status(400).json({
        success: false,
        message: 'user_id and agent_id are required',
      });
    }

    // Verify user and agent exist
    const user = await User.findById(user_id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const agent = await Agent.findById(agent_id);
    if (!agent) {
      return res.status(404).json({
        success: false,
        message: 'Agent not found',
      });
    }

    // Validate numeric fields
    if (max_order_amount <= 0 || daily_limit <= 0) {
      return res.status(400).json({
        success: false,
        message: 'max_order_amount and daily_limit must be positive',
      });
    }

    if (require_approval_threshold < 0 || require_approval_threshold > 1) {
      return res.status(400).json({
        success: false,
        message: 'require_approval_threshold must be between 0 and 1',
      });
    }

    const delegation = await Delegation.create({
      user_id,
      agent_id,
      scope,
      max_order_amount,
      daily_limit,
      instruments_allowed: Array.isArray(instruments_allowed) ? instruments_allowed : [],
      auto_execute,
      require_approval_threshold,
      valid_to: valid_to ? new Date(valid_to) : null,
    });

    res.status(201).json({
      success: true,
      data: delegation,
      message: 'Delegation created. User approval required before activation.',
    });
  } catch (error) {
    logger.error('Error creating delegation:', error);
    
    if (error.code === '23505') { // Unique constraint violation
      return res.status(409).json({
        success: false,
        message: 'Delegation already exists for this user-agent pair',
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Error creating delegation',
    });
  }
});

/**
 * GET /api/delegations/:id
 * Get delegation by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const delegation = await Delegation.findById(parseInt(req.params.id));
    
    if (!delegation) {
      return res.status(404).json({
        success: false,
        message: 'Delegation not found',
      });
    }
    
    res.json({
      success: true,
      data: delegation,
    });
  } catch (error) {
    logger.error('Error getting delegation:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting delegation',
    });
  }
});

/**
 * PATCH /api/delegations/:id/approve
 * Approve a delegation
 */
router.patch('/:id/approve', async (req, res) => {
  try {
    const { approved } = req.body;
    
    if (typeof approved !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'approved must be a boolean',
      });
    }

    const delegation = await Delegation.updateApproval(parseInt(req.params.id), approved);
    
    if (!delegation) {
      return res.status(404).json({
        success: false,
        message: 'Delegation not found',
      });
    }
    
    res.json({
      success: true,
      data: delegation,
      message: `Delegation ${approved ? 'approved' : 'rejected'}`,
    });
  } catch (error) {
    logger.error('Error approving delegation:', error);
    res.status(500).json({
      success: false,
      message: 'Error approving delegation',
    });
  }
});

/**
 * DELETE /api/delegations/:id
 * Revoke a delegation
 */
router.delete('/:id', async (req, res) => {
  try {
    const delegation = await Delegation.revoke(parseInt(req.params.id));
    
    if (!delegation) {
      return res.status(404).json({
        success: false,
        message: 'Delegation not found',
      });
    }
    
    res.json({
      success: true,
      data: delegation,
      message: 'Delegation revoked',
    });
  } catch (error) {
    logger.error('Error revoking delegation:', error);
    res.status(500).json({
      success: false,
      message: 'Error revoking delegation',
    });
  }
});

module.exports = router;

