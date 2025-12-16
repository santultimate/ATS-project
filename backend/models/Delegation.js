const pool = require('../config/database');
const logger = require('../services/logger');

class Delegation {
  /**
   * Create a new delegation
   * @param {Object} data - Delegation data
   * @returns {Promise<Object>} Created delegation
   */
  static async create(data) {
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
    } = data;

    const client = await pool.connect();
    try {
      const result = await client.query(
        `INSERT INTO delegations 
         (user_id, agent_id, scope, max_order_amount, daily_limit, 
          instruments_allowed, auto_execute, require_approval_threshold, valid_to) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) 
         RETURNING *`,
        [
          user_id,
          agent_id,
          scope,
          max_order_amount,
          daily_limit,
          instruments_allowed,
          auto_execute,
          require_approval_threshold,
          valid_to,
        ]
      );

      logger.info(`Delegation created: User ${user_id} -> Agent ${agent_id}`);
      return result.rows[0];
    } finally {
      client.release();
    }
  }

  /**
   * Find active delegation for user and agent
   * @param {number} userId - User ID
   * @param {number} agentId - Agent ID
   * @returns {Promise<Object|null>} Active delegation or null
   */
  static async findActive(userId, agentId) {
    const result = await pool.query(
      `SELECT * FROM delegations 
       WHERE user_id = $1 
         AND agent_id = $2 
         AND active = true 
         AND approved_by_user = true
         AND (valid_to IS NULL OR valid_to > now())
         AND valid_from <= now()
       ORDER BY created_at DESC 
       LIMIT 1`,
      [userId, agentId]
    );
    return result.rows[0] || null;
  }

  /**
   * Find delegation by ID
   * @param {number} id - Delegation ID
   * @returns {Promise<Object|null>} Delegation or null
   */
  static async findById(id) {
    const result = await pool.query(
      'SELECT * FROM delegations WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  }

  /**
   * Update delegation approval status
   * @param {number} id - Delegation ID
   * @param {boolean} approved - Approval status
   * @returns {Promise<Object>} Updated delegation
   */
  static async updateApproval(id, approved) {
    const result = await pool.query(
      `UPDATE delegations 
       SET approved_by_user = $1, updated_at = now() 
       WHERE id = $2 
       RETURNING *`,
      [approved, id]
    );
    return result.rows[0];
  }

  /**
   * Revoke delegation
   * @param {number} id - Delegation ID
   * @returns {Promise<Object>} Updated delegation
   */
  static async revoke(id) {
    const result = await pool.query(
      `UPDATE delegations 
       SET active = false, updated_at = now() 
       WHERE id = $1 
       RETURNING *`,
      [id]
    );
    logger.info(`Delegation ${id} revoked`);
    return result.rows[0];
  }

  /**
   * Get delegations for a user
   * @param {number} userId - User ID
   * @returns {Promise<Array>} List of delegations
   */
  static async findByUserId(userId) {
    const result = await pool.query(
      `SELECT d.*, a.name as agent_name 
       FROM delegations d 
       JOIN agents a ON d.agent_id = a.id 
       WHERE d.user_id = $1 
       ORDER BY d.created_at DESC`,
      [userId]
    );
    return result.rows;
  }
}

module.exports = Delegation;

