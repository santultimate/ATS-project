// routes/agents.js
const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { hashKey, createAgent, findAgentById } = require('../utils/helpers');
const { getDB } = require('../models/db');

// Create agent
router.post('/agents', async (req, res) => {
  try {
    const { name } = req.body;
    
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Agent name is required'
      });
    }

    // Generate API key
    const apiKey = `ak_${uuidv4().replace(/-/g, '')}`;
    const apiKeyHash = hashKey(apiKey);

    const agent = await createAgent({
      name: name.trim(),
      api_key_hash: apiKeyHash
    });

    res.status(201).json({
      success: true,
      data: {
        ...agent,
        api_key: apiKey // Only shown once
      },
      message: 'Agent created successfully. Save the API key - it will not be shown again.'
    });
  } catch (error) {
    console.error('Error creating agent:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating agent'
    });
  }
});

// List agents
router.get('/agents', async (req, res) => {
  try {
    const db = await getDB();
    const agents = db.data.agents.map(a => ({
      id: a.id,
      name: a.name,
      active: a.active,
      created_at: a.created_at
    }));
    
    res.json({
      success: true,
      data: agents
    });
  } catch (error) {
    console.error('Error listing agents:', error);
    res.status(500).json({
      success: false,
      message: 'Error listing agents'
    });
  }
});

// Get agent by ID
router.get('/agents/:id', async (req, res) => {
  try {
    const agent = await findAgentById(req.params.id);
    
    if (!agent) {
      return res.status(404).json({
        success: false,
        message: 'Agent not found'
      });
    }

    res.json({
      success: true,
      data: {
        id: agent.id,
        name: agent.name,
        active: agent.active,
        created_at: agent.created_at
      }
    });
  } catch (error) {
    console.error('Error getting agent:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting agent'
    });
  }
});

module.exports = router;




