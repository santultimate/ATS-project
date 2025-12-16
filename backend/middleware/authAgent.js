const { hashKey } = require('../utils/helpers');
const logger = require('../services/logger');

/**
 * Middleware to authenticate agent via API key
 * Expects x-agent-key header
 * Uses Knex via req.db
 */
async function authAgent(req, res, next) {
  try {
    const apiKey = req.headers['x-agent-key'];
    
    if (!apiKey) {
      return res.status(401).json({
        success: false,
        message: 'No agent API key provided',
      });
    }

    // Hash the provided key
    const hashed = hashKey(apiKey);

    // Find agent by hashed key
    const agent = await req.db('agents')
      .where({ api_key_hash: hashed, active: true })
      .first();
    
    if (!agent) {
      logger.warn(`Invalid agent API key attempt from IP: ${req.ip}`);
      return res.status(403).json({
        success: false,
        message: 'Invalid or inactive agent API key',
      });
    }

    req.agent = {
      id: agent.id,
      name: agent.name,
      active: agent.active
    };

    logger.debug(`Agent authenticated: ${agent.name} (ID: ${agent.id})`);
    next();
  } catch (error) {
    logger.error('Error in agent authentication:', error);
    return res.status(500).json({
      success: false,
      message: 'Authentication error',
    });
  }
}

module.exports = authAgent;

