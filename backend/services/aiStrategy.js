const binance = require('./binanceClient');
const logger = require('./logger');

/**
 * Simple Moving Average calculation
 * @param {Array<number>} prices - Array of prices
 * @param {number} period - Period for MA
 * @returns {number} Moving average
 */
function sma(prices, period) {
  if (prices.length < period) {
    return null;
  }
  const slice = prices.slice(-period);
  return slice.reduce((a, b) => a + b, 0) / slice.length;
}

/**
 * Calculate RSI (Relative Strength Index)
 * @param {Array<number>} prices - Array of closing prices
 * @param {number} period - RSI period (default: 14)
 * @returns {number} RSI value (0-100)
 */
function calculateRSI(prices, period = 14) {
  if (prices.length < period + 1) {
    return null;
  }

  const changes = [];
  for (let i = 1; i < prices.length; i++) {
    changes.push(prices[i] - prices[i - 1]);
  }

  const gains = changes.map(c => c > 0 ? c : 0);
  const losses = changes.map(c => c < 0 ? -c : 0);

  const avgGain = gains.slice(-period).reduce((a, b) => a + b, 0) / period;
  const avgLoss = losses.slice(-period).reduce((a, b) => a + b, 0) / period;

  if (avgLoss === 0) {
    return 100;
  }

  const rs = avgGain / avgLoss;
  return 100 - (100 / (1 + rs));
}

/**
 * Propose an order based on Moving Average Crossover strategy
 * @param {string} symbol - Trading pair (e.g., 'BTCUSDT')
 * @param {Object} options - Strategy options
 * @param {string} options.timeframe - Timeframe (default: '1h')
 * @param {number} options.shortPeriod - Short MA period (default: 50)
 * @param {number} options.longPeriod - Long MA period (default: 200)
 * @param {number} options.minConfidence - Minimum confidence threshold (default: 0.6)
 * @returns {Promise<Object>} Order proposal
 */
async function proposeOrder(symbol, options = {}) {
  const {
    timeframe = '1h',
    shortPeriod = 50,
    longPeriod = 200,
    minConfidence = 0.6,
  } = options;

  try {
    // Get candles for analysis
    const limit = Math.max(longPeriod + 50, 250); // Get enough data
    const candles = await binance.getCandles({
      symbol,
      interval: timeframe,
      limit,
    });

    if (!candles || candles.length < longPeriod) {
      return {
        action: 'HOLD',
        reason: 'insufficient_data',
        confidence: 0,
        symbol,
      };
    }

    // Extract closing prices
    const closes = candles.map(c => parseFloat(c.close));
    const currentPrice = closes[closes.length - 1];

    // Calculate moving averages
    const shortMA = sma(closes, shortPeriod);
    const longMA = sma(closes, longPeriod);

    if (!shortMA || !longMA) {
      return {
        action: 'HOLD',
        reason: 'insufficient_data_for_ma',
        confidence: 0,
        symbol,
      };
    }

    // Calculate RSI for additional confirmation
    const rsi = calculateRSI(closes);

    // Determine signal
    let action = 'HOLD';
    let reason = 'no_signal';
    let confidence = 0;

    // Bullish signal: short MA crosses above long MA
    if (shortMA > longMA) {
      const maRatio = shortMA / longMA;
      const maDiff = ((shortMA - longMA) / longMA) * 100;
      
      // Higher confidence if MA difference is significant
      confidence = Math.min(0.95, 0.5 + (maDiff / 2) / 100);
      
      // RSI confirmation: not overbought
      if (rsi && rsi < 70) {
        confidence = Math.min(0.95, confidence + 0.1);
        action = 'BUY';
        reason = 'ma_cross_up_rsi_ok';
      } else if (rsi && rsi >= 70) {
        // Overbought, reduce confidence
        confidence = Math.max(0.3, confidence - 0.2);
        action = 'HOLD';
        reason = 'ma_cross_up_but_overbought';
      } else {
        action = 'BUY';
        reason = 'ma_cross_up';
      }
    }
    // Bearish signal: short MA crosses below long MA
    else if (shortMA < longMA) {
      const maRatio = longMA / shortMA;
      const maDiff = ((longMA - shortMA) / longMA) * 100;
      
      confidence = Math.min(0.95, 0.5 + (maDiff / 2) / 100);
      
      // RSI confirmation: not oversold
      if (rsi && rsi > 30) {
        confidence = Math.min(0.95, confidence + 0.1);
        action = 'SELL';
        reason = 'ma_cross_down_rsi_ok';
      } else if (rsi && rsi <= 30) {
        // Oversold, reduce confidence
        confidence = Math.max(0.3, confidence - 0.2);
        action = 'HOLD';
        reason = 'ma_cross_down_but_oversold';
      } else {
        action = 'SELL';
        reason = 'ma_cross_down';
      }
    }

    // Only propose if confidence meets threshold
    if (confidence < minConfidence) {
      action = 'HOLD';
      reason = 'low_confidence';
    }

    // Calculate suggested quantity (simplified - should be based on available balance)
    // This is just a placeholder - actual quantity should be calculated by the caller
    const suggestedQty = null; // Will be calculated based on available balance

    logger.info(`AI Proposal for ${symbol}: ${action} (confidence: ${confidence.toFixed(2)}, reason: ${reason})`);

    return {
      action,
      symbol,
      reason,
      confidence: Math.round(confidence * 100) / 100,
      currentPrice,
      shortMA: Math.round(shortMA * 100) / 100,
      longMA: Math.round(longMA * 100) / 100,
      rsi: rsi ? Math.round(rsi * 100) / 100 : null,
      suggestedQty,
      timeframe,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    logger.error(`Error proposing order for ${symbol}:`, error);
    return {
      action: 'HOLD',
      reason: 'error',
      confidence: 0,
      symbol,
      error: error.message,
    };
  }
}

/**
 * Propose orders for multiple symbols
 * @param {Array<string>} symbols - Array of trading pairs
 * @param {Object} options - Strategy options
 * @returns {Promise<Array>} Array of proposals
 */
async function proposeOrdersForSymbols(symbols, options = {}) {
  const proposals = await Promise.all(
    symbols.map(symbol => proposeOrder(symbol, options))
  );
  
  // Filter out HOLD actions and sort by confidence
  return proposals
    .filter(p => p.action !== 'HOLD')
    .sort((a, b) => b.confidence - a.confidence);
}

module.exports = {
  proposeOrder,
  proposeOrdersForSymbols,
  sma,
  calculateRSI,
};

