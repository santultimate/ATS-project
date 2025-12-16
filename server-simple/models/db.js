// models/db.js - Stockage léger avec lowdb
const { Low, JSONFile } = require('lowdb');
const { join } = require('path');
const fs = require('fs');

// Ensure data directory exists
const dataDir = join(__dirname, '../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const file = join(dataDir, 'db.json');
const adapter = new JSONFile(file);
const db = new Low(adapter);

// Initialize database with default structure
async function init() {
  await db.read();
  
  // Set default data structure if empty
  db.data = db.data || {
    agents: [],
    delegations: [],
    order_audit: [],
    users: []
  };
  
  await db.write();
  console.log('📁 Database file:', file);
}

async function getDB() {
  if (!db.data) {
    await init();
  }
  return db;
}

module.exports = { getDB, init, db };




