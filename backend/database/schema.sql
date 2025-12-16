-- Agents table
CREATE TABLE IF NOT EXISTS agents (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  api_key_hash TEXT NOT NULL UNIQUE,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);

-- Users table (for delegation management)
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  binance_api_key_encrypted TEXT,
  binance_api_secret_encrypted TEXT,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);

-- Delegations table
CREATE TABLE IF NOT EXISTS delegations (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  agent_id INTEGER NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  scope TEXT NOT NULL DEFAULT 'spot:trade', -- e.g. 'spot:trade', 'futures:trade'
  max_order_amount NUMERIC NOT NULL DEFAULT 1000,
  daily_limit NUMERIC NOT NULL DEFAULT 10000,
  instruments_allowed TEXT[], -- e.g. ['BTCUSDT', 'ETHUSDT']
  auto_execute BOOLEAN DEFAULT FALSE,
  require_approval_threshold NUMERIC DEFAULT 0.5, -- percentage of daily_limit
  approved_by_user BOOLEAN DEFAULT FALSE,
  valid_from TIMESTAMP DEFAULT now(),
  valid_to TIMESTAMP,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now(),
  CONSTRAINT unique_user_agent UNIQUE(user_id, agent_id)
);

-- Order audit table
CREATE TABLE IF NOT EXISTS order_audit (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  agent_id INTEGER REFERENCES agents(id) ON DELETE SET NULL,
  request_id TEXT NOT NULL UNIQUE,
  order_payload JSONB NOT NULL,
  estimated_cost NUMERIC,
  result_payload JSONB,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, pending_approval, placed, rejected, failed, cancelled
  reason TEXT,
  requires_approval BOOLEAN DEFAULT FALSE,
  approved_by_user BOOLEAN DEFAULT FALSE,
  approved_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT now(),
  executed_at TIMESTAMP
);

-- Daily limits tracking
CREATE TABLE IF NOT EXISTS daily_limits (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  agent_id INTEGER NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  delegation_id INTEGER NOT NULL REFERENCES delegations(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  amount_used NUMERIC DEFAULT 0,
  order_count INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now(),
  CONSTRAINT unique_user_agent_date UNIQUE(user_id, agent_id, date)
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL, -- order_placed, approval_required, limit_exceeded, error
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  metadata JSONB,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT now()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_delegations_user_agent ON delegations(user_id, agent_id);
CREATE INDEX IF NOT EXISTS idx_delegations_active ON delegations(active, valid_from, valid_to);
CREATE INDEX IF NOT EXISTS idx_order_audit_user ON order_audit(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_audit_agent ON order_audit(agent_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_audit_status ON order_audit(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_daily_limits_date ON daily_limits(date, user_id, agent_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, read, created_at DESC);

