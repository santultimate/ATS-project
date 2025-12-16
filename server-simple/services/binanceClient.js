// services/binanceClient.js
const Binance = require('binance-api-node').default;

let client = null;
let options = null;
let initialized = false;

function init({ apiKey, apiSecret, useTestnet = false }) {
  if (!apiKey || !apiSecret) {
    console.warn('⚠️  Binance credentials not provided');
    return;
  }

  options = { apiKey, apiSecret };
  
  if (useTestnet) {
    // For testnet, binance-api-node supports custom base URLs
    options.httpBase = 'https://testnet.binance.vision';
    options.wsBase = 'wss://testnet.binance.vision';
  }
  
  client = Binance(options);
  initialized = true;
  console.log(`✅ Binance client initialized (testnet: ${useTestnet})`);
}

function isInitialized() {
  return initialized && client !== null;
}

async function getLastPrice(symbol) {
  if (!client) throw new Error('Binance client not initialized');
  
  const prices = await client.prices({ symbol });
  const p = prices[symbol];
  
  if (!p) throw new Error(`Price not found for ${symbol}`);
  return parseFloat(p);
}

async function getAccountInfo() {
  if (!client) throw new Error('Binance client not initialized');
  return await client.accountInfo();
}

async function placeOrder(order) {
  if (!client) throw new Error('Binance client not initialized');
  
  // order: { symbol, side, type, quantity, price? }
  // Ensure strings for price/quantity if needed
  const payload = {
    symbol: order.symbol.toUpperCase(),
    side: order.side.toUpperCase(),
    type: order.type.toUpperCase(),
    quantity: order.quantity.toString()
  };

  // Add price for LIMIT orders
  if (order.type.toUpperCase() === 'LIMIT' && order.price) {
    payload.price = order.price.toString();
    payload.timeInForce = order.timeInForce || 'GTC';
  }

  // NOTE: for MARKET orders Binance expects no price for SPOT market
  return await client.order(payload);
}

async function getCandles(symbol, interval = '1m', limit = 200) {
  if (!client) throw new Error('Binance client not initialized');
  return await client.candles({ symbol, interval, limit });
}

module.exports = { 
  init, 
  getLastPrice, 
  getAccountInfo, 
  placeOrder, 
  getCandles,
  isInitialized
};




