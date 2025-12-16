const Binance = require('binance-api-node').default;
const logger = require('./logger');

let client = null;
let isTestnet = false;

/**
 * Initialize Binance client
 * @param {string} apiKey - Binance API key
 * @param {string} apiSecret - Binance API secret
 * @param {boolean} testnet - Use testnet (default: false)
 */
function init(apiKey, apiSecret, testnet = false) {
  isTestnet = testnet;
  
  if (testnet) {
    client = Binance({
      apiKey,
      apiSecret,
      httpBase: 'https://testnet.binance.vision',
      wsBase: 'wss://testnet.binance.vision/ws',
    });
    logger.info('Binance Testnet client initialized');
  } else {
    client = Binance({
      apiKey,
      apiSecret,
    });
    logger.info('Binance Production client initialized');
  }
}

/**
 * Get last price for a symbol
 * @param {string} symbol - Trading pair (e.g., 'BTCUSDT')
 * @returns {Promise<number>} Last price
 */
async function getLastPrice(symbol) {
  try {
    const ticker = await client.prices({ symbol });
    const price = parseFloat(ticker[symbol]);
    if (isNaN(price)) {
      throw new Error(`Invalid price for symbol ${symbol}`);
    }
    return price;
  } catch (error) {
    logger.error(`Error getting last price for ${symbol}:`, error);
    throw error;
  }
}

/**
 * Get account information
 * @returns {Promise<Object>} Account info with balances
 */
async function getAccountInfo() {
  try {
    const account = await client.accountInfo();
    return account;
  } catch (error) {
    logger.error('Error getting account info:', error);
    throw error;
  }
}

/**
 * Get available balance for a specific asset
 * @param {string} asset - Asset symbol (e.g., 'USDT', 'BTC')
 * @returns {Promise<number>} Available balance
 */
async function getAvailableBalance(asset) {
  try {
    const account = await client.accountInfo();
    const balance = account.balances.find(b => b.asset === asset);
    return balance ? parseFloat(balance.free) : 0;
  } catch (error) {
    logger.error(`Error getting balance for ${asset}:`, error);
    throw error;
  }
}

/**
 * Get candles/klines for technical analysis
 * @param {Object} params - { symbol, interval, limit }
 * @returns {Promise<Array>} Array of candles
 */
async function getCandles({ symbol, interval = '1m', limit = 200 }) {
  try {
    const candles = await client.candles({ symbol, interval, limit });
    return candles;
  } catch (error) {
    logger.error(`Error getting candles for ${symbol}:`, error);
    throw error;
  }
}

/**
 * Place an order
 * @param {Object} order - Order parameters
 * @param {string} order.symbol - Trading pair
 * @param {string} order.side - 'BUY' or 'SELL'
 * @param {string} order.type - 'MARKET' or 'LIMIT'
 * @param {string|number} order.quantity - Order quantity
 * @param {string|number} [order.price] - Price (required for LIMIT orders)
 * @param {string} [order.timeInForce] - 'GTC', 'IOC', 'FOK' (for LIMIT orders)
 * @returns {Promise<Object>} Order result
 */
async function placeOrder(order) {
  try {
    const {
      symbol,
      side,
      type,
      quantity,
      price,
      timeInForce = 'GTC',
    } = order;

    // Validate required fields
    if (!symbol || !side || !type || !quantity) {
      throw new Error('Missing required order parameters');
    }

    // Prepare order object
    const orderParams = {
      symbol: symbol.toUpperCase(),
      side: side.toUpperCase(),
      type: type.toUpperCase(),
      quantity: quantity.toString(),
    };

    // Add price for LIMIT orders
    if (type.toUpperCase() === 'LIMIT') {
      if (!price) {
        throw new Error('Price is required for LIMIT orders');
      }
      orderParams.price = price.toString();
      orderParams.timeInForce = timeInForce;
    }

    logger.info(`Placing order: ${JSON.stringify(orderParams)}`);
    const result = await client.order(orderParams);
    logger.info(`Order placed successfully: ${result.orderId}`);
    
    return result;
  } catch (error) {
    logger.error('Error placing order:', error);
    throw error;
  }
}

/**
 * Get order status
 * @param {string} symbol - Trading pair
 * @param {number} orderId - Order ID
 * @returns {Promise<Object>} Order status
 */
async function getOrderStatus(symbol, orderId) {
  try {
    const order = await client.getOrder({ symbol, orderId });
    return order;
  } catch (error) {
    logger.error(`Error getting order status for ${orderId}:`, error);
    throw error;
  }
}

/**
 * Cancel an order
 * @param {string} symbol - Trading pair
 * @param {number} orderId - Order ID
 * @returns {Promise<Object>} Cancellation result
 */
async function cancelOrder(symbol, orderId) {
  try {
    const result = await client.cancelOrder({ symbol, orderId });
    logger.info(`Order ${orderId} cancelled successfully`);
    return result;
  } catch (error) {
    logger.error(`Error cancelling order ${orderId}:`, error);
    throw error;
  }
}

/**
 * Check if client is initialized
 * @returns {boolean}
 */
function isInitialized() {
  return client !== null;
}

module.exports = {
  init,
  getLastPrice,
  getAccountInfo,
  getAvailableBalance,
  getCandles,
  placeOrder,
  getOrderStatus,
  cancelOrder,
  isInitialized,
};

