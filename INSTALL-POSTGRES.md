# 📦 Installation PostgreSQL - macOS

## Option 1: Homebrew (Recommandé)

### Installer PostgreSQL

```bash
# Installer Homebrew si pas déjà fait
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Installer PostgreSQL
brew install postgresql@14

# Démarrer PostgreSQL
brew services start postgresql@14

# Vérifier qu'il tourne
pg_isready
```

### Créer la Base de Données

```bash
# Créer la base de données
createdb agent_trading

# Ou via psql
psql postgres
CREATE DATABASE agent_trading;
\q
```

### Configurer .env

```bash
cd backend
# Éditer .env et mettre:
# DB_PASSWORD= (laisser vide si pas de mot de passe, ou votre mot de passe)
```

Par défaut, PostgreSQL avec Homebrew n'a souvent pas de mot de passe pour l'utilisateur local.

## Option 2: Docker Desktop

### Installer Docker Desktop

1. Télécharger depuis: https://www.docker.com/products/docker-desktop
2. Installer et démarrer Docker Desktop
3. Attendre que Docker soit prêt (icône dans la barre de menu)

### Puis exécuter

```bash
docker run -d \
  --name postgres-agent \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=agent_trading \
  -p 5432:5432 \
  postgres:15-alpine

# Attendre 5 secondes
sleep 5

# Vérifier
docker ps | grep postgres-agent
```

### Configurer .env

```bash
cd backend
# Mettre dans .env:
# DB_PASSWORD=postgres
```

## Option 3: PostgreSQL.app (GUI)

1. Télécharger depuis: https://postgresapp.com/
2. Installer et démarrer l'app
3. Créer une nouvelle base de données `agent_trading`
4. Configurer .env avec les credentials affichés

## Après Installation

```bash
cd backend

# Vérifier la connexion
node -e "
const Knex = require('knex');
const config = require('./knexfile');
const knex = Knex(config.development);
knex.raw('SELECT 1')
  .then(() => {
    console.log('✅ Connexion OK!');
    process.exit(0);
  })
  .catch(e => {
    console.error('❌ Erreur:', e.message);
    process.exit(1);
  });
"

# Si OK, continuer avec:
npm run migrate
npm run seed
npm run create-agent
npm run dev
```

## Dépannage

### Erreur: "command not found: createdb"
- PostgreSQL n'est pas dans le PATH
- Solution: `export PATH="/opt/homebrew/opt/postgresql@14/bin:$PATH"` (ajouter dans ~/.zshrc)

### Erreur: "could not connect to server"
- PostgreSQL n'est pas démarré
- Solution: `brew services start postgresql@14`

### Erreur: "password authentication failed"
- Vérifier le mot de passe dans .env
- Par défaut Homebrew PostgreSQL n'a souvent pas de mot de passe




