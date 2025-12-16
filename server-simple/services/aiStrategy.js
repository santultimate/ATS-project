// services/aiStrategy.js - Proposeur d'ordres (MA crossover)
const binance = require('./binanceClient');

function sma(arr) {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

/**
 * proposeOrder(symbol, opts)
 * returns { action: 'BUY'|'SELL'|'HOLD', reason, confidence, suggestedQty, suggestedPrice }
 */
async function proposeOrder(symbol, opts = {}) {
  try {
    const interval = opts.interval || '1h';
    const candles = await binance.getCandles(symbol, interval, 300); // last candles
    
    const closes = candles.map(c => parseFloat(c.close)).filter(Boolean);
    
    if (closes.length < 200) {
      return { 
        action: 'HOLD', 
        reason: 'insufficient_data', 
        confidence: 0,
        symbol 
      };
    }

    const shortMA = sma(closes.slice(-50));
    const longMA = sma(closes.slice(-200));
    const lastPrice = closes[closes.length - 1];

    if (shortMA > longMA * 1.001) { // small threshold
      // Propose buy
      const suggestedQty = opts.riskAmount ? (opts.riskAmount / lastPrice) : undefined;
      const confidence = Math.min(0.95, (shortMA / longMA - 1) * 10); // Scale confidence
      
      return { 
        action: 'BUY', 
        reason: 'MA_cross_up', 
        confidence: Math.max(0.5, confidence),
        suggestedQty, 
        suggestedPrice: lastPrice,
        symbol,
        shortMA,
        longMA,
        currentPrice: lastPrice
      };
    } else if (shortMA < longMA * 0.999) {
      // Propose sell
      const confidence = Math.min(0.95, (1 - shortMA / longMA) * 10);
      
      return { 
        action: 'SELL', 
        reason: 'MA_cross_down', 
        confidence: Math.max(0.5, confidence),
        suggestedQty: undefined, 
        suggestedPrice: lastPrice,
        symbol,
        shortMA,
        longMA,
        currentPrice: lastPrice
      };
    } else {
      return { 
        action: 'HOLD', 
        reason: 'no_signal', 
        confidence: 0,
        symbol,
        currentPrice: lastPrice
      };
    }
  } catch (error) {
    console.error('AI strategy error:', error);
    return {
      action: 'HOLD',
      reason: 'error',
      confidence: 0,
      symbol,
      error: error.message
    };
  }
}

module.exports = { proposeOrder };




