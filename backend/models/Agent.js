const pool = require('../config/database');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');
const logger = require('../services/logger');

class Agent {
  /**
   * Create a new agent
   * @param {Object} data - Agent data
   * @param {string} data.name - Agent name
   * @returns {Promise<Object>} Created agent with api_key
   */
  static async create({ name }) {
    const client = await pool.connect();
    try {
      // Generate API key
      const apiKey = `ak_${uuidv4().replace(/-/g, '')}`;
      const apiKeyHash = await bcrypt.hash(apiKey, parseInt(process.env.BCRYPT_ROUNDS || 12));

      const result = await client.query(
        `INSERT INTO agents (name, api_key_hash) 
         VALUES ($1, $2) 
         RETURNING id, name, active, created_at`,
        [name, apiKeyHash]
      );

      logger.info(`Agent created: ${name} (ID: ${result.rows[0].id})`);

      return {
        ...result.rows[0],
        api_key: apiKey, // Only returned once on creation
      };
    } finally {
      client.release();
    }
  }

  /**
   * Find agent by API key hash
   * @param {string} apiKeyHash - Hashed API key
   * @returns {Promise<Object|null>} Agent or null
   */
  static async findByApiKeyHash(apiKeyHash) {
    const result = await pool.query(
      'SELECT id, name, active, created_at FROM agents WHERE api_key_hash = $1',
      [apiKeyHash]
    );
    return result.rows[0] || null;
  }

  /**
   * Find agent by ID
   * @param {number} id - Agent ID
   * @returns {Promise<Object|null>} Agent or null
   */
  static async findById(id) {
    const result = await pool.query(
      'SELECT id, name, active, created_at FROM agents WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  }

  /**
   * Verify API key
   * @param {string} apiKey - Plain API key
   * @returns {Promise<Object|null>} Agent or null if invalid
   */
  static async verifyApiKey(apiKey) {
    const agents = await pool.query(
      'SELECT id, name, api_key_hash, active FROM agents WHERE active = true'
    );

    for (const agent of agents.rows) {
      const isValid = await bcrypt.compare(apiKey, agent.api_key_hash);
      if (isValid) {
        return {
          id: agent.id,
          name: agent.name,
          active: agent.active,
        };
      }
    }

    return null;
  }

  /**
   * Update agent status
   * @param {number} id - Agent ID
   * @param {boolean} active - Active status
   * @returns {Promise<Object>} Updated agent
   */
  static async updateStatus(id, active) {
    const result = await pool.query(
      `UPDATE agents 
       SET active = $1, updated_at = now() 
       WHERE id = $2 
       RETURNING id, name, active, created_at`,
      [active, id]
    );
    return result.rows[0];
  }

  /**
   * List all agents
   * @returns {Promise<Array>} List of agents
   */
  static async findAll() {
    const result = await pool.query(
      'SELECT id, name, active, created_at FROM agents ORDER BY created_at DESC'
    );
    return result.rows;
  }
}

module.exports = Agent;

