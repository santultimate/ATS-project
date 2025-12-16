const pool = require('../config/database');
const logger = require('../services/logger');

class DailyLimit {
  /**
   * Get or create daily limit tracking for today
   * @param {number} userId - User ID
   * @param {number} agentId - Agent ID
   * @param {number} delegationId - Delegation ID
   * @returns {Promise<Object>} Daily limit entry
   */
  static async getOrCreateToday(userId, agentId, delegationId) {
    const today = new Date().toISOString().split('T')[0];
    
    const existing = await pool.query(
      `SELECT * FROM daily_limits 
       WHERE user_id = $1 AND agent_id = $2 AND date = $3`,
      [userId, agentId, today]
    );

    if (existing.rows.length > 0) {
      return existing.rows[0];
    }

    // Create new entry for today
    const result = await pool.query(
      `INSERT INTO daily_limits (user_id, agent_id, delegation_id, date) 
       VALUES ($1, $2, $3, $4) 
       RETURNING *`,
      [userId, agentId, delegationId, today]
    );

    return result.rows[0];
  }

  /**
   * Increment daily limit usage
   * @param {number} userId - User ID
   * @param {number} agentId - Agent ID
   * @param {number} amount - Amount to add
   * @returns {Promise<Object>} Updated daily limit
   */
  static async incrementUsage(userId, agentId, amount) {
    const today = new Date().toISOString().split('T')[0];
    
    const result = await pool.query(
      `UPDATE daily_limits 
       SET amount_used = amount_used + $1, 
           order_count = order_count + 1,
           updated_at = now() 
       WHERE user_id = $2 AND agent_id = $3 AND date = $4 
       RETURNING *`,
      [amount, userId, agentId, today]
    );

    if (result.rows.length === 0) {
      throw new Error('Daily limit entry not found');
    }

    logger.info(`Daily limit updated: User ${userId}, Agent ${agentId}, Amount: ${amount}`);
    return result.rows[0];
  }

  /**
   * Check if daily limit is exceeded
   * @param {number} userId - User ID
   * @param {number} agentId - Agent ID
   * @param {number} dailyLimit - Maximum daily limit
   * @param {number} additionalAmount - Amount to check
   * @returns {Promise<Object>} { exceeded: boolean, current: number, remaining: number }
   */
  static async checkLimit(userId, agentId, dailyLimit, additionalAmount = 0) {
    const today = new Date().toISOString().split('T')[0];
    
    const result = await pool.query(
      `SELECT amount_used FROM daily_limits 
       WHERE user_id = $1 AND agent_id = $2 AND date = $3`,
      [userId, agentId, today]
    );

    const currentUsed = result.rows.length > 0 ? parseFloat(result.rows[0].amount_used) : 0;
    const totalWithAdditional = currentUsed + additionalAmount;

    return {
      exceeded: totalWithAdditional > dailyLimit,
      current: currentUsed,
      remaining: Math.max(0, dailyLimit - currentUsed),
      wouldExceed: totalWithAdditional > dailyLimit,
    };
  }

  /**
   * Get daily limit history
   * @param {number} userId - User ID
   * @param {number} agentId - Agent ID
   * @param {number} days - Number of days to retrieve
   * @returns {Promise<Array>} List of daily limit entries
   */
  static async getHistory(userId, agentId, days = 30) {
    const result = await pool.query(
      `SELECT * FROM daily_limits 
       WHERE user_id = $1 AND agent_id = $2 
         AND date >= CURRENT_DATE - INTERVAL '${days} days'
       ORDER BY date DESC`,
      [userId, agentId]
    );
    return result.rows;
  }
}

module.exports = DailyLimit;

