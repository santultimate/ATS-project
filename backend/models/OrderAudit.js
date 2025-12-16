const pool = require('../config/database');
const logger = require('../services/logger');

class OrderAudit {
  /**
   * Create a new order audit entry
   * @param {Object} data - Order audit data
   * @returns {Promise<Object>} Created audit entry
   */
  static async create(data) {
    const {
      user_id,
      agent_id,
      request_id,
      order_payload,
      estimated_cost,
      result_payload,
      status = 'pending',
      reason,
      requires_approval = false,
    } = data;

    const client = await pool.connect();
    try {
      const result = await client.query(
        `INSERT INTO order_audit 
         (user_id, agent_id, request_id, order_payload, estimated_cost, 
          result_payload, status, reason, requires_approval) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) 
         RETURNING *`,
        [
          user_id,
          agent_id,
          request_id,
          JSON.stringify(order_payload),
          estimated_cost,
          result_payload ? JSON.stringify(result_payload) : null,
          status,
          reason,
          requires_approval,
        ]
      );

      logger.info(`Order audit created: ${request_id} (Status: ${status})`);
      return result.rows[0];
    } finally {
      client.release();
    }
  }

  /**
   * Update order audit status
   * @param {string} requestId - Request ID
   * @param {Object} updates - Updates to apply
   * @returns {Promise<Object>} Updated audit entry
   */
  static async update(requestId, updates) {
    const {
      status,
      result_payload,
      reason,
      approved_by_user,
      executed_at,
    } = updates;

    const setParts = [];
    const values = [];
    let paramCount = 1;

    if (status !== undefined) {
      setParts.push(`status = $${paramCount++}`);
      values.push(status);
    }
    if (result_payload !== undefined) {
      setParts.push(`result_payload = $${paramCount++}`);
      values.push(JSON.stringify(result_payload));
    }
    if (reason !== undefined) {
      setParts.push(`reason = $${paramCount++}`);
      values.push(reason);
    }
    if (approved_by_user !== undefined) {
      setParts.push(`approved_by_user = $${paramCount++}, approved_at = now()`);
      values.push(approved_by_user);
    }
    if (executed_at !== undefined) {
      setParts.push(`executed_at = $${paramCount++}`);
      values.push(executed_at);
    }

    if (setParts.length === 0) {
      throw new Error('No updates provided');
    }

    values.push(requestId);
    const result = await pool.query(
      `UPDATE order_audit 
       SET ${setParts.join(', ')} 
       WHERE request_id = $${paramCount} 
       RETURNING *`,
      values
    );

    return result.rows[0];
  }

  /**
   * Find audit by request ID
   * @param {string} requestId - Request ID
   * @returns {Promise<Object|null>} Audit entry or null
   */
  static async findByRequestId(requestId) {
    const result = await pool.query(
      'SELECT * FROM order_audit WHERE request_id = $1',
      [requestId]
    );
    return result.rows[0] || null;
  }

  /**
   * Find audit by ID
   * @param {number} id - Audit ID
   * @returns {Promise<Object|null>} Audit entry or null
   */
  static async findById(id) {
    const result = await pool.query(
      'SELECT * FROM order_audit WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  }

  /**
   * Get audit logs for a user
   * @param {number} userId - User ID
   * @param {Object} options - Query options (limit, offset, status)
   * @returns {Promise<Array>} List of audit entries
   */
  static async findByUserId(userId, options = {}) {
    const { limit = 100, offset = 0, status } = options;
    let query = `
      SELECT oa.*, a.name as agent_name 
      FROM order_audit oa 
      LEFT JOIN agents a ON oa.agent_id = a.id 
      WHERE oa.user_id = $1
    `;
    const values = [userId];
    let paramCount = 2;

    if (status) {
      query += ` AND oa.status = $${paramCount++}`;
      values.push(status);
    }

    query += ` ORDER BY oa.created_at DESC LIMIT $${paramCount++} OFFSET $${paramCount++}`;
    values.push(limit, offset);

    const result = await pool.query(query, values);
    return result.rows;
  }

  /**
   * Get pending approvals for a user
   * @param {number} userId - User ID
   * @returns {Promise<Array>} List of pending approvals
   */
  static async findPendingApprovals(userId) {
    const result = await pool.query(
      `SELECT oa.*, a.name as agent_name 
       FROM order_audit oa 
       LEFT JOIN agents a ON oa.agent_id = a.id 
       WHERE oa.user_id = $1 
         AND oa.status = 'pending_approval' 
         AND oa.requires_approval = true
       ORDER BY oa.created_at DESC`,
      [userId]
    );
    return result.rows;
  }
}

module.exports = OrderAudit;

