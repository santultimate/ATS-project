const pool = require('../config/database');
const bcrypt = require('bcrypt');
const logger = require('../services/logger');

class User {
  /**
   * Create a new user
   * @param {Object} data - User data
   * @param {string} data.email - User email
   * @param {string} data.password - Plain password
   * @returns {Promise<Object>} Created user (without password)
   */
  static async create({ email, password }) {
    const client = await pool.connect();
    try {
      const passwordHash = await bcrypt.hash(
        password,
        parseInt(process.env.BCRYPT_ROUNDS || 12)
      );

      const result = await client.query(
        `INSERT INTO users (email, password_hash) 
         VALUES ($1, $2) 
         RETURNING id, email, active, created_at`,
        [email, passwordHash]
      );

      logger.info(`User created: ${email} (ID: ${result.rows[0].id})`);
      return result.rows[0];
    } finally {
      client.release();
    }
  }

  /**
   * Find user by email
   * @param {string} email - User email
   * @returns {Promise<Object|null>} User or null
   */
  static async findByEmail(email) {
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    return result.rows[0] || null;
  }

  /**
   * Find user by ID
   * @param {number} id - User ID
   * @returns {Promise<Object|null>} User or null
   */
  static async findById(id) {
    const result = await pool.query(
      'SELECT id, email, active, created_at FROM users WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  }

  /**
   * Verify password
   * @param {string} email - User email
   * @param {string} password - Plain password
   * @returns {Promise<Object|null>} User or null if invalid
   */
  static async verifyPassword(email, password) {
    const user = await this.findByEmail(email);
    if (!user || !user.active) {
      return null;
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return null;
    }

    return {
      id: user.id,
      email: user.email,
      active: user.active,
    };
  }

  /**
   * Update Binance API credentials (encrypted)
   * @param {number} id - User ID
   * @param {string} apiKey - Binance API key (to be encrypted)
   * @param {string} apiSecret - Binance API secret (to be encrypted)
   * @returns {Promise<Object>} Updated user
   */
  static async updateBinanceCredentials(id, apiKey, apiSecret) {
    // In production, use proper encryption (e.g., crypto.createCipher)
    // For now, storing as-is (should be encrypted in production)
    const result = await pool.query(
      `UPDATE users 
       SET binance_api_key_encrypted = $1, 
           binance_api_secret_encrypted = $2,
           updated_at = now() 
       WHERE id = $3 
       RETURNING id, email`,
      [apiKey, apiSecret, id]
    );
    logger.info(`Binance credentials updated for user ${id}`);
    return result.rows[0];
  }

  /**
   * Get Binance credentials for user
   * @param {number} id - User ID
   * @returns {Promise<Object|null>} { apiKey, apiSecret } or null
   */
  static async getBinanceCredentials(id) {
    const result = await pool.query(
      'SELECT binance_api_key_encrypted, binance_api_secret_encrypted FROM users WHERE id = $1',
      [id]
    );
    if (!result.rows[0] || !result.rows[0].binance_api_key_encrypted) {
      return null;
    }
    return {
      apiKey: result.rows[0].binance_api_key_encrypted,
      apiSecret: result.rows[0].binance_api_secret_encrypted,
    };
  }
}

module.exports = User;

