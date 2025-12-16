/**
 * Migration: Create all tables
 * Run: npm run migrate
 */

exports.up = async function(knex) {
  // Users table
  await knex.schema.createTable('users', t => {
    t.increments('id').primary();
    t.string('username').notNullable().unique();
    t.string('email').unique();
    t.string('password_hash').notNullable();
    t.string('binance_api_key_encrypted');
    t.string('binance_api_secret_encrypted');
    t.boolean('active').defaultTo(true);
    t.timestamps(true, true);
  });

  // Agents table
  await knex.schema.createTable('agents', t => {
    t.increments('id').primary();
    t.string('name').notNullable().unique();
    t.string('api_key_hash').notNullable().unique();
    t.boolean('active').defaultTo(true);
    t.timestamps(true, true);
  });

  // Delegations table
  await knex.schema.createTable('delegations', t => {
    t.increments('id').primary();
    t.integer('user_id').notNullable().references('users.id').onDelete('CASCADE');
    t.integer('agent_id').notNullable().references('agents.id').onDelete('CASCADE');
    t.text('scope').defaultTo('spot:trade');
    t.decimal('max_order_amount', 24, 8).notNullable().defaultTo(1000);
    t.decimal('daily_limit', 24, 8).notNullable().defaultTo(10000);
    t.specificType('instruments_allowed', 'text[]');
    t.boolean('auto_execute').defaultTo(false);
    t.boolean('require_approval').defaultTo(false);
    t.decimal('require_approval_threshold', 24, 8).defaultTo(0.5);
    t.boolean('approved_by_user').defaultTo(false);
    t.boolean('active').defaultTo(true);
    t.timestamp('valid_from').defaultTo(knex.fn.now());
    t.timestamp('valid_to');
    t.timestamps(true, true);
    t.unique(['user_id', 'agent_id']);
  });

  // Order audit table
  await knex.schema.createTable('order_audit', t => {
    t.increments('id').primary();
    t.integer('user_id').notNullable().references('users.id').onDelete('CASCADE');
    t.integer('agent_id').references('agents.id').onDelete('SET NULL');
    t.string('request_id').notNullable().unique();
    t.jsonb('order_payload').notNullable();
    t.decimal('estimated_cost', 24, 8);
    t.jsonb('result_payload');
    t.string('status').notNullable().defaultTo('pending');
    t.text('reason');
    t.boolean('requires_approval').defaultTo(false);
    t.boolean('approved_by_user').defaultTo(false);
    t.timestamp('approved_at');
    t.timestamp('executed_at');
    t.timestamps(true, true);
  });

  // Daily limits tracking
  await knex.schema.createTable('daily_limits', t => {
    t.increments('id').primary();
    t.integer('user_id').notNullable().references('users.id').onDelete('CASCADE');
    t.integer('agent_id').notNullable().references('agents.id').onDelete('CASCADE');
    t.integer('delegation_id').notNullable().references('delegations.id').onDelete('CASCADE');
    t.date('date').notNullable().defaultTo(knex.fn.now());
    t.decimal('amount_used', 24, 8).defaultTo(0);
    t.integer('order_count').defaultTo(0);
    t.timestamps(true, true);
    t.unique(['user_id', 'agent_id', 'date']);
  });

  // Notifications table
  await knex.schema.createTable('notifications', t => {
    t.increments('id').primary();
    t.integer('user_id').notNullable().references('users.id').onDelete('CASCADE');
    t.string('type').notNullable();
    t.string('title').notNullable();
    t.text('message').notNullable();
    t.jsonb('metadata');
    t.boolean('read').defaultTo(false);
    t.timestamps(true, true);
  });

  // Indexes for performance
  await knex.schema.raw('CREATE INDEX IF NOT EXISTS idx_delegations_user_agent ON delegations(user_id, agent_id)');
  await knex.schema.raw('CREATE INDEX IF NOT EXISTS idx_delegations_active ON delegations(active, valid_from, valid_to)');
  await knex.schema.raw('CREATE INDEX IF NOT EXISTS idx_order_audit_user ON order_audit(user_id, created_at DESC)');
  await knex.schema.raw('CREATE INDEX IF NOT EXISTS idx_order_audit_agent ON order_audit(agent_id, created_at DESC)');
  await knex.schema.raw('CREATE INDEX IF NOT EXISTS idx_order_audit_status ON order_audit(status, created_at DESC)');
  await knex.schema.raw('CREATE INDEX IF NOT EXISTS idx_daily_limits_date ON daily_limits(date, user_id, agent_id)');
  await knex.schema.raw('CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, read, created_at DESC)');
};

exports.down = async function(knex) {
  await knex.schema.dropTableIfExists('notifications');
  await knex.schema.dropTableIfExists('daily_limits');
  await knex.schema.dropTableIfExists('order_audit');
  await knex.schema.dropTableIfExists('delegations');
  await knex.schema.dropTableIfExists('agents');
  await knex.schema.dropTableIfExists('users');
};




