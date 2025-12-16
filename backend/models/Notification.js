const pool = require('../config/database');
const logger = require('../services/logger');

class Notification {
  /**
   * Create a new notification
   * @param {Object} data - Notification data
   * @returns {Promise<Object>} Created notification
   */
  static async create(data) {
    const {
      user_id,
      type,
      title,
      message,
      metadata = {},
    } = data;

    const result = await pool.query(
      `INSERT INTO notifications (user_id, type, title, message, metadata) 
       VALUES ($1, $2, $3, $4, $5) 
       RETURNING *`,
      [user_id, type, title, message, JSON.stringify(metadata)]
    );

    logger.info(`Notification created: ${type} for user ${user_id}`);
    return result.rows[0];
  }

  /**
   * Mark notification as read
   * @param {number} id - Notification ID
   * @param {number} userId - User ID (for security)
   * @returns {Promise<Object>} Updated notification
   */
  static async markAsRead(id, userId) {
    const result = await pool.query(
      `UPDATE notifications 
       SET read = true 
       WHERE id = $1 AND user_id = $2 
       RETURNING *`,
      [id, userId]
    );
    return result.rows[0];
  }

  /**
   * Mark all notifications as read for a user
   * @param {number} userId - User ID
   * @returns {Promise<number>} Number of notifications marked as read
   */
  static async markAllAsRead(userId) {
    const result = await pool.query(
      `UPDATE notifications 
       SET read = true 
       WHERE user_id = $1 AND read = false 
       RETURNING id`,
      [userId]
    );
    return result.rowCount;
  }

  /**
   * Get notifications for a user
   * @param {number} userId - User ID
   * @param {Object} options - Query options (limit, offset, unreadOnly)
   * @returns {Promise<Array>} List of notifications
   */
  static async findByUserId(userId, options = {}) {
    const { limit = 50, offset = 0, unreadOnly = false } = options;
    
    let query = 'SELECT * FROM notifications WHERE user_id = $1';
    const values = [userId];
    let paramCount = 2;

    if (unreadOnly) {
      query += ` AND read = false`;
    }

    query += ` ORDER BY created_at DESC LIMIT $${paramCount++} OFFSET $${paramCount++}`;
    values.push(limit, offset);

    const result = await pool.query(query, values);
    return result.rows;
  }

  /**
   * Get unread count for a user
   * @param {number} userId - User ID
   * @returns {Promise<number>} Unread count
   */
  static async getUnreadCount(userId) {
    const result = await pool.query(
      'SELECT COUNT(*) as count FROM notifications WHERE user_id = $1 AND read = false',
      [userId]
    );
    return parseInt(result.rows[0].count);
  }

  /**
   * Delete notification
   * @param {number} id - Notification ID
   * @param {number} userId - User ID (for security)
   * @returns {Promise<boolean>} Success
   */
  static async delete(id, userId) {
    const result = await pool.query(
      'DELETE FROM notifications WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    return result.rowCount > 0;
  }
}

module.exports = Notification;

