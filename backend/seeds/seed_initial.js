/**
 * Seed: Initial data
 * Run: npm run seed
 */
const bcrypt = require('bcrypt');

exports.seed = async function(knex) {
  // Clean existing data
  await knex('order_audit').del();
  await knex('daily_limits').del();
  await knex('notifications').del();
  await knex('delegations').del();
  await knex('agents').del();
  await knex('users').del();

  // Create demo user
  const [userResult] = await knex('users').insert({
    username: 'demo_user',
    email: 'demo@example.com',
    password_hash: await bcrypt.hash('demo_pass', 10),
    active: true
  }).returning('id');

  const userId = typeof userResult === 'object' ? userResult.id : userResult;
  console.log('✅ Demo user created:', userId);

  // Create demo agent (api_key_hash will be filled by create_agent_delegation.js script)
  const [agentResult] = await knex('agents').insert({
    name: 'demo_agent',
    api_key_hash: 'TO_BE_FILLED', // Will be updated by script
    active: true
  }).returning('id');

  const agentId = typeof agentResult === 'object' ? agentResult.id : agentResult;
  console.log('✅ Demo agent created:', agentId);

  // Create delegation for demo_user -> demo_agent
  const [delegationResult] = await knex('delegations').insert({
    user_id: userId,
    agent_id: agentId,
    scope: 'spot:trade',
    max_order_amount: 200.00,
    daily_limit: 1000.00,
    instruments_allowed: ['BTCUSDT', 'ETHUSDT', 'BNBUSDT'],
    auto_execute: false,
    require_approval: true,
    require_approval_threshold: 300.00,
    approved_by_user: false, // Must be approved manually
    active: true
  }).returning('id');

  const delegationId = typeof delegationResult === 'object' ? delegationResult.id : delegationResult;
  console.log('✅ Demo delegation created:', delegationId);
  console.log('');
  console.log('📝 Next step: Run "npm run create-agent" to generate agent API key');
};

