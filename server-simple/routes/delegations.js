// routes/delegations.js
const express = require('express');
const router = express.Router();
const { createDelegation, updateDelegation, findDelegation, findAgentById } = require('../utils/helpers');
const { getDB } = require('../models/db');

// Create delegation
router.post('/delegations', async (req, res) => {
  try {
    const {
      user_id,
      agent_id,
      scope = 'spot:trade',
      max_order_amount = 1000,
      daily_limit = 10000,
      instruments_allowed = [],
      auto_execute = false,
      require_approval = true,
      require_approval_threshold = null,
      valid_to = null
    } = req.body;

    if (!user_id || !agent_id) {
      return res.status(400).json({
        success: false,
        message: 'user_id and agent_id are required'
      });
    }

    // Verify agent exists
    const agent = await findAgentById(agent_id);
    if (!agent) {
      return res.status(404).json({
        success: false,
        message: 'Agent not found'
      });
    }

    // Calculate approval threshold if not provided
    const approvalThreshold = require_approval_threshold || 
                              (daily_limit ? daily_limit * 0.5 : 0);

    const delegation = await createDelegation({
      user_id,
      agent_id,
      scope,
      max_order_amount,
      daily_limit,
      instruments_allowed: Array.isArray(instruments_allowed) ? instruments_allowed : [],
      auto_execute,
      require_approval,
      require_approval_threshold: approvalThreshold,
      valid_from: new Date().toISOString(),
      valid_to: valid_to ? new Date(valid_to).toISOString() : null
    });

    res.status(201).json({
      success: true,
      data: delegation,
      message: 'Delegation created. User approval required before activation.'
    });
  } catch (error) {
    console.error('Error creating delegation:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating delegation'
    });
  }
});

// Get delegations for user
router.get('/delegations', async (req, res) => {
  try {
    const userId = req.query.userId;
    
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'userId query parameter is required'
      });
    }

    const db = await getDB();
    const delegations = db.data.delegations.filter(d => d.user_id === userId);
    
    res.json({
      success: true,
      data: delegations
    });
  } catch (error) {
    console.error('Error getting delegations:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting delegations'
    });
  }
});

// Approve delegation
router.patch('/delegations/:id/approve', async (req, res) => {
  try {
    const { approved } = req.body;
    
    if (typeof approved !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'approved must be a boolean'
      });
    }

    const delegation = await updateDelegation(req.params.id, {
      approved_by_user: approved
    });

    if (!delegation) {
      return res.status(404).json({
        success: false,
        message: 'Delegation not found'
      });
    }

    res.json({
      success: true,
      data: delegation,
      message: `Delegation ${approved ? 'approved' : 'rejected'}`
    });
  } catch (error) {
    console.error('Error approving delegation:', error);
    res.status(500).json({
      success: false,
      message: 'Error approving delegation'
    });
  }
});

// Revoke delegation
router.delete('/delegations/:id', async (req, res) => {
  try {
    const delegation = await updateDelegation(req.params.id, {
      active: false
    });

    if (!delegation) {
      return res.status(404).json({
        success: false,
        message: 'Delegation not found'
      });
    }

    res.json({
      success: true,
      data: delegation,
      message: 'Delegation revoked'
    });
  } catch (error) {
    console.error('Error revoking delegation:', error);
    res.status(500).json({
      success: false,
      message: 'Error revoking delegation'
    });
  }
});

module.exports = router;




