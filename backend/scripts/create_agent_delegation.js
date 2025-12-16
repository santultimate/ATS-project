#!/usr/bin/env node
/**
 * Script to generate agent API key and update database
 * Usage: npm run create-agent
 */

require('dotenv').config();
const Knex = require('knex');
const knexConfig = require('../knexfile');
const knex = Knex(knexConfig.development);
const crypto = require('crypto');

function hashKey(key) {
  const salt = process.env.AGENT_KEY_SIGNING_SALT || 'change_this_long_secret';
  return crypto.createHmac('sha256', salt).update(key).digest('hex');
}

async function main() {
  try {
    // Generate agent key (32 bytes = 64 hex chars)
    const agentKey = crypto.randomBytes(32).toString('hex');
    const hashed = hashKey(agentKey);

    // Find agent with name 'demo_agent' or first agent
    let agent = await knex('agents').where({ name: 'demo_agent' }).first();
    
    if (!agent) {
      // Try to find any agent with TO_BE_FILLED
      agent = await knex('agents').where({ api_key_hash: 'TO_BE_FILLED' }).first();
    }

    if (!agent) {
      console.error('❌ No agent found. Please run migrations and seeds first:');
      console.error('   npm run migrate');
      console.error('   npm run seed');
      process.exit(1);
    }

    // Update agent with hashed key
    await knex('agents').where({ id: agent.id }).update({ api_key_hash: hashed });

    console.log('');
    console.log('═══════════════════════════════════════════════════════');
    console.log('✅ Agent API Key Generated');
    console.log('═══════════════════════════════════════════════════════');
    console.log('');
    console.log('Agent ID:', agent.id);
    console.log('Agent Name:', agent.name);
    console.log('');
    console.log('⚠️  ⚠️  ⚠️  IMPORTANT: SAVE THIS KEY ⚠️  ⚠️  ⚠️');
    console.log('');
    console.log('AGENT_KEY (secret):');
    console.log(agentKey);
    console.log('');
    console.log('This is your x-agent-key header value.');
    console.log('It will NOT be shown again!');
    console.log('');
    console.log('═══════════════════════════════════════════════════════');
    console.log('');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    await knex.destroy();
  }
}

main();




