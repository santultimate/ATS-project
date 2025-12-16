#!/usr/bin/env node
/**
 * Script d'initialisation complète
 * Crée un agent, un user et une délégation de test
 * Usage: node scripts/init-complete.js [email] [password] [agent_name]
 */

require('dotenv').config();
const Agent = require('../models/Agent');
const User = require('../models/User');
const Delegation = require('../models/Delegation');
const logger = require('../services/logger');

async function initComplete() {
  try {
    console.log('🚀 Initialisation complète du système...\n');

    // Paramètres
    const email = process.argv[2] || 'test@example.com';
    const password = process.argv[3] || 'test123456';
    const agentName = process.argv[4] || 'Trading Bot Test';

    // 1. Créer un utilisateur
    console.log('📝 Création de l\'utilisateur...');
    let user;
    try {
      user = await User.create({ email, password });
      console.log(`✅ Utilisateur créé:`);
      console.log(`   ID: ${user.id}`);
      console.log(`   Email: ${user.email}\n`);
    } catch (error) {
      if (error.code === '23505') { // Unique constraint
        console.log('⚠️  Utilisateur existe déjà, récupération...');
        user = await User.findByEmail(email);
        console.log(`✅ Utilisateur trouvé:`);
        console.log(`   ID: ${user.id}`);
        console.log(`   Email: ${user.email}\n`);
      } else {
        throw error;
      }
    }

    // 2. Créer un agent
    console.log('📝 Création de l\'agent...');
    const agent = await Agent.create({ name: agentName });
    console.log(`✅ Agent créé:`);
    console.log(`   ID: ${agent.id}`);
    console.log(`   Name: ${agent.name}`);
    console.log(`   API Key: ${agent.api_key}`);
    console.log('');
    console.log('⚠️  ⚠️  ⚠️  IMPORTANT: SAUVEGARDEZ CETTE API KEY ⚠️  ⚠️  ⚠️');
    console.log(`   ${agent.api_key}`);
    console.log('   Elle ne sera plus affichée!\n');

    // 3. Créer une délégation
    console.log('📝 Création de la délégation...');
    let delegation;
    try {
      delegation = await Delegation.create({
        user_id: user.id,
        agent_id: agent.id,
        scope: 'spot:trade',
        max_order_amount: 100,
        daily_limit: 1000,
        instruments_allowed: ['BTCUSDT', 'ETHUSDT', 'BNBUSDT'],
        auto_execute: false,
        require_approval_threshold: 0.5, // 50% de daily_limit = 500
        valid_to: null
      });
      console.log(`✅ Délégation créée:`);
      console.log(`   ID: ${delegation.id}`);
      console.log(`   User ID: ${delegation.user_id}`);
      console.log(`   Agent ID: ${delegation.agent_id}`);
      console.log(`   Max Order: $${delegation.max_order_amount}`);
      console.log(`   Daily Limit: $${delegation.daily_limit}`);
      console.log(`   Instruments: ${delegation.instruments_allowed.join(', ')}\n`);
    } catch (error) {
      if (error.code === '23505') { // Unique constraint
        console.log('⚠️  Délégation existe déjà pour ce user-agent pair\n');
        delegation = await Delegation.findActive(user.id, agent.id);
        if (!delegation) {
          const allDelegations = await Delegation.findByUserId(user.id);
          delegation = allDelegations.find(d => d.agent_id === agent.id);
        }
      } else {
        throw error;
      }
    }

    // Résumé
    console.log('═══════════════════════════════════════════════════════');
    console.log('✅ INITIALISATION TERMINÉE');
    console.log('═══════════════════════════════════════════════════════\n');
    console.log('📋 Informations de connexion:');
    console.log(`   User ID: ${user.id}`);
    console.log(`   Agent ID: ${agent.id}`);
    console.log(`   Agent API Key: ${agent.api_key}`);
    console.log(`   Delegation ID: ${delegation?.id || 'N/A'}\n`);
    
    console.log('📝 Prochaines étapes:');
    console.log('');
    console.log('1. Approuver la délégation:');
    console.log(`   curl -X PATCH http://localhost:3000/api/delegations/${delegation?.id}/approve \\`);
    console.log('     -H "Content-Type: application/json" \\');
    console.log('     -d \'{"approved": true}\'');
    console.log('');
    console.log('2. Tester une proposition IA:');
    console.log(`   curl -X POST http://localhost:3000/api/ai/propose \\`);
    console.log('     -H "Content-Type: application/json" \\');
    console.log(`     -H "x-agent-key: ${agent.api_key}" \\`);
    console.log('     -d \'{"userId": ' + user.id + ', "agentId": ' + agent.id + ', "symbol": "BTCUSDT"}\'');
    console.log('');
    console.log('3. Placer un ordre (dry-run):');
    console.log(`   curl -X POST http://localhost:3000/api/agents/${agent.id}/trade \\`);
    console.log('     -H "Content-Type: application/json" \\');
    console.log(`     -H "x-agent-key: ${agent.api_key}" \\`);
    console.log('     -d \'{');
    console.log('       "userId": ' + user.id + ',');
    console.log('       "symbol": "BTCUSDT",');
    console.log('       "side": "BUY",');
    console.log('       "type": "MARKET",');
    console.log('       "quantity": 0.001,');
    console.log('       "dryRun": true');
    console.log('     }\'');
    console.log('');
    console.log('4. Ouvrir le dashboard Angular:');
    console.log('   cd frontend && npm start');
    console.log('   Puis ouvrir http://localhost:4200');
    console.log('');
    console.log('═══════════════════════════════════════════════════════\n');

    logger.info(`Complete initialization done: User ${user.id}, Agent ${agent.id}`);
  } catch (error) {
    console.error('❌ Erreur lors de l\'initialisation:', error.message);
    logger.error('Init complete error:', error);
    process.exit(1);
  } finally {
    // Close database connection
    const pool = require('../config/database');
    await pool.end();
  }
}

initComplete();

