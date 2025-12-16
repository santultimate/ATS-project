#!/usr/bin/env node

/**
 * Script utilitaire pour créer un utilisateur
 * Usage: node scripts/create-user.js <email> <password>
 */

const bcrypt = require('bcrypt');
const pool = require('../config/database');
const logger = require('../services/logger');

async function createUser(email, password) {
  if (!email || !password) {
    console.error('Usage: node scripts/create-user.js <email> <password>');
    process.exit(1);
  }

  const client = await pool.connect();
  
  try {
    // Vérifier si l'utilisateur existe déjà
    const existing = await client.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (existing.rows.length > 0) {
      console.log(`❌ User avec l'email ${email} existe déjà (ID: ${existing.rows[0].id})`);
      process.exit(1);
    }

    // Hasher le mot de passe
    const passwordHash = await bcrypt.hash(
      password,
      parseInt(process.env.BCRYPT_ROUNDS || 12)
    );

    // Créer l'utilisateur
    const result = await client.query(
      `INSERT INTO users (email, password_hash) 
       VALUES ($1, $2) 
       RETURNING id, email, created_at`,
      [email, passwordHash]
    );

    const user = result.rows[0];
    console.log('✅ User créé avec succès:');
    console.log(`   ID: ${user.id}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Créé le: ${user.created_at}`);
    console.log('');
    console.log('📝 Vous pouvez maintenant créer une délégation pour cet utilisateur');

    logger.info(`User created via script: ${email} (ID: ${user.id})`);
  } catch (error) {
    logger.error('Error creating user:', error);
    console.error('❌ Erreur lors de la création du user:', error.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

// Récupérer les arguments de la ligne de commande
const [, , email, password] = process.argv;

createUser(email, password);




