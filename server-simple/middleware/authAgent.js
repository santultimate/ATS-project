// middleware/authAgent.js
const { hashKey, findAgentByKeyHash } = require('../utils/helpers');

module.exports = async function authAgent(req, res, next) {
  try {
    const key = req.headers['x-agent-key'];
    
    if (!key) {
      return res.status(401).json({ 
        success: false,
        message: 'No agent key provided' 
      });
    }

    const hashed = hashKey(key);
    const agent = await findAgentByKeyHash(hashed);
    
    if (!agent) {
      return res.status(403).json({ 
        success: false,
        message: 'Agent not found or inactive' 
      });
    }

    req.agent = agent;
    next();
  } catch (e) {
    console.error('authAgent error', e);
    res.status(500).json({ 
      success: false,
      message: 'Auth error' 
    });
  }
};




