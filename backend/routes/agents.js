const express = require('express');
const router = express.Router();
const Agent = require('../models/Agent');
const logger = require('../services/logger');

/**
 * GET /api/agents
 * List all agents (admin only - add auth middleware in production)
 */
router.get('/', async (req, res) => {
  try {
    const agents = await Agent.findAll();
    res.json({
      success: true,
      data: agents,
    });
  } catch (error) {
    logger.error('Error listing agents:', error);
    res.status(500).json({
      success: false,
      message: 'Error listing agents',
    });
  }
});

/**
 * POST /api/agents
 * Create a new agent
 */
router.post('/', async (req, res) => {
  try {
    const { name } = req.body;
    
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Agent name is required',
      });
    }

    const agent = await Agent.create({ name: name.trim() });
    
    res.status(201).json({
      success: true,
      data: agent,
      message: 'Agent created successfully. Save the API key - it will not be shown again.',
    });
  } catch (error) {
    logger.error('Error creating agent:', error);
    
    if (error.code === '23505') { // Unique constraint violation
      return res.status(409).json({
        success: false,
        message: 'Agent with this name already exists',
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Error creating agent',
    });
  }
});

/**
 * GET /api/agents/:id
 * Get agent by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const agent = await Agent.findById(parseInt(req.params.id));
    
    if (!agent) {
      return res.status(404).json({
        success: false,
        message: 'Agent not found',
      });
    }
    
    res.json({
      success: true,
      data: agent,
    });
  } catch (error) {
    logger.error('Error getting agent:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting agent',
    });
  }
});

/**
 * PATCH /api/agents/:id/status
 * Update agent status (activate/deactivate)
 */
router.patch('/:id/status', async (req, res) => {
  try {
    const { active } = req.body;
    
    if (typeof active !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'active must be a boolean',
      });
    }

    const agent = await Agent.updateStatus(parseInt(req.params.id), active);
    
    if (!agent) {
      return res.status(404).json({
        success: false,
        message: 'Agent not found',
      });
    }
    
    res.json({
      success: true,
      data: agent,
      message: `Agent ${active ? 'activated' : 'deactivated'}`,
    });
  } catch (error) {
    logger.error('Error updating agent status:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating agent status',
    });
  }
});

module.exports = router;

