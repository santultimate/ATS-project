const crypto = require('crypto');

/**
 * Hash agent key using HMAC
 */
function hashKey(key) {
  const salt = process.env.AGENT_KEY_SIGNING_SALT || 'change_this_long_secret';
  return crypto.createHmac('sha256', salt).update(key).digest('hex');
}

/**
 * Generate unique request ID
 */
function generateRequestId() {
  return crypto.randomBytes(12).toString('hex');
}

/**
 * Compute available balance for a symbol
 * @param {Object} accountInfo - Binance account info
 * @param {string} symbol - Trading pair (e.g., 'BTCUSDT')
 * @returns {number} Available balance in quote currency
 */
function computeAvailable(accountInfo, symbol) {
  const knownQuotes = ['USDT', 'BUSD', 'USDC', 'USD', 'TUSD', 'BTC', 'ETH', 'BNB'];
  let quote = null;
  
  for (const q of knownQuotes) {
    if (symbol.endsWith(q)) {
      quote = q;
      break;
    }
  }
  
  if (!quote) {
    // Fallback to last 4 chars
    quote = symbol.slice(-4);
  }

  const balances = (accountInfo && accountInfo.balances) ? accountInfo.balances : [];
  const assetEntry = balances.find(b => b.asset === quote);
  const free = assetEntry ? parseFloat(assetEntry.free || 0) : 0;
  
  return free;
}

module.exports = {
  hashKey,
  generateRequestId,
  computeAvailable
};




