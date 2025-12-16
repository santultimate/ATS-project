// utils/helpers.js
const crypto = require('crypto');
const { getDB } = require('../models/db');

function hashKey(k) {
  return crypto.createHash('sha256').update(k).digest('hex');
}

function generateRequestId() {
  return crypto.randomBytes(12).toString('hex');
}

/**
 * computeAvailable(accountInfo, symbol)
 * - symbol ex: 'BTCUSDT' => quoteAsset = 'USDT'
 * - accountInfo: result from binance client.accountInfo() (contains balances array)
 */
function computeAvailable(accountInfo, symbol) {
  // Safest: assume pair ends with common quotes like USDT, BUSD, BTC etc.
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

// DB operations wrappers
async function findAgentByKeyHash(hash) {
  const db = await getDB();
  return db.data.agents.find(a => a.api_key_hash === hash && a.active !== false);
}

async function findAgentById(id) {
  const db = await getDB();
  return db.data.agents.find(a => a.id === id && a.active !== false);
}

async function findDelegation(userId, agentId) {
  const db = await getDB();
  const now = new Date().toISOString();
  
  return db.data.delegations.find(d =>
    d.user_id === userId &&
    d.agent_id === agentId &&
    (d.valid_from ? d.valid_from <= now : true) &&
    (d.valid_to ? d.valid_to >= now : true) &&
    d.active !== false &&
    d.approved_by_user === true
  );
}

async function createOrderAudit(entry) {
  const db = await getDB();
  entry.id = generateRequestId();
  entry.created_at = new Date().toISOString();
  db.data.order_audit.push(entry);
  await db.write();
  return entry;
}

async function updateOrderAudit(requestId, updates) {
  const db = await getDB();
  const entry = db.data.order_audit.find(a => a.request_id === requestId);
  if (entry) {
    Object.assign(entry, updates);
    entry.updated_at = new Date().toISOString();
    await db.write();
  }
  return entry;
}

async function createAgent(data) {
  const db = await getDB();
  const agent = {
    id: generateRequestId(),
    name: data.name,
    api_key_hash: data.api_key_hash,
    active: true,
    created_at: new Date().toISOString()
  };
  db.data.agents.push(agent);
  await db.write();
  return agent;
}

async function createDelegation(data) {
  const db = await getDB();
  const delegation = {
    id: generateRequestId(),
    ...data,
    active: true,
    approved_by_user: false,
    created_at: new Date().toISOString()
  };
  db.data.delegations.push(delegation);
  await db.write();
  return delegation;
}

async function updateDelegation(id, updates) {
  const db = await getDB();
  const delegation = db.data.delegations.find(d => d.id === id);
  if (delegation) {
    Object.assign(delegation, updates);
    delegation.updated_at = new Date().toISOString();
    await db.write();
  }
  return delegation;
}

module.exports = {
  hashKey,
  generateRequestId,
  computeAvailable,
  findAgentByKeyHash,
  findAgentById,
  findDelegation,
  createOrderAudit,
  updateOrderAudit,
  createAgent,
  createDelegation,
  updateDelegation
};




