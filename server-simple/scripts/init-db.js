#!/usr/bin/env node
// scripts/init-db.js - Script d'initialisation pour créer un agent et une délégation de test

const { init: initDB, getDB } = require('../models/db');
const { hashKey, createAgent, createDelegation } = require('../utils/helpers');
const { v4: uuidv4 } = require('uuid');

async function init() {
  console.log('🚀 Initializing database...');
  
  await initDB();
  const db = await getDB();

  // Create a test agent
  console.log('📝 Creating test agent...');
  const apiKey = `ak_${uuidv4().replace(/-/g, '')}`;
  const apiKeyHash = hashKey(apiKey);
  
  const agent = await createAgent({
    name: 'Test Trading Bot',
    api_key_hash: apiKeyHash
  });

  console.log('✅ Agent created:');
  console.log(`   ID: ${agent.id}`);
  console.log(`   Name: ${agent.name}`);
  console.log(`   API Key: ${apiKey}`);
  console.log('');
  console.log('⚠️  SAVE THIS API KEY - it will not be shown again!');
  console.log('');

  // Create a test user (just an ID for now)
  const testUserId = 'user_1';
  
  // Create a test delegation
  console.log('📝 Creating test delegation...');
  const delegation = await createDelegation({
    user_id: testUserId,
    agent_id: agent.id,
    scope: 'spot:trade',
    max_order_amount: 100,
    daily_limit: 1000,
    instruments_allowed: ['BTCUSDT', 'ETHUSDT'],
    auto_execute: false,
    require_approval: true,
    require_approval_threshold: 500, // Require approval for orders > 500
    valid_from: new Date().toISOString(),
    valid_to: null
  });

  console.log('✅ Delegation created:');
  console.log(`   ID: ${delegation.id}`);
  console.log(`   User ID: ${delegation.user_id}`);
  console.log(`   Agent ID: ${delegation.agent_id}`);
  console.log(`   Max Order: $${delegation.max_order_amount}`);
  console.log(`   Daily Limit: $${delegation.daily_limit}`);
  console.log('');
  console.log('📝 Next steps:');
  console.log('   1. Approve the delegation:');
  console.log(`      PATCH /api/delegations/${delegation.id}/approve`);
  console.log('      Body: { "approved": true }');
  console.log('');
  console.log('   2. Test AI proposal:');
  console.log('      POST /api/ai/propose');
  console.log('      Headers: { "x-agent-key": "' + apiKey + '" }');
  console.log('      Body: { "symbol": "BTCUSDT" }');
  console.log('');
  console.log('   3. Test order (dry-run):');
  console.log('      POST /api/agents/' + agent.id + '/trade');
  console.log('      Headers: { "x-agent-key": "' + apiKey + '" }');
  console.log('      Body: { "userId": "' + testUserId + '", "symbol": "BTCUSDT", "side": "BUY", "type": "MARKET", "quantity": 0.001, "dryRun": true }');
  console.log('');
}

init().catch(error => {
  console.error('❌ Error:', error);
  process.exit(1);
});




