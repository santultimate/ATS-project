# 🔧 Configuration Base de Données

## Option 1: Docker (Recommandé - Plus Simple)

### Démarrer PostgreSQL avec Docker

```bash
# Depuis la racine du projet
docker-compose up -d db

# Attendre quelques secondes que PostgreSQL démarre
sleep 5

# Vérifier que c'est démarré
docker-compose ps
```

### Puis exécuter les migrations

```bash
cd backend
npm run migrate
npm run seed
npm run create-agent
```

## Option 2: PostgreSQL Local

### Installer PostgreSQL

**macOS:**
```bash
brew install postgresql@14
brew services start postgresql@14
```

**Linux (Ubuntu/Debian):**
```bash
sudo apt-get update
sudo apt-get install postgresql postgresql-contrib
sudo systemctl start postgresql
```

### Créer la base de données

```bash
# Se connecter à PostgreSQL
psql -U postgres

# Créer la base de données
CREATE DATABASE agent_trading;

# Vérifier
\l

# Quitter
\q
```

### Configurer .env

Vérifier que `backend/.env` contient:
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=agent_trading
DB_USER=postgres
DB_PASSWORD=votre_mot_de_passe
```

### Exécuter les migrations

```bash
cd backend
npm run migrate
npm run seed
npm run create-agent
```

## Option 3: Docker Compose Complet

Démarrer tout le système avec Docker:

```bash
# Depuis la racine
docker-compose up --build

# Dans un autre terminal, exécuter migrations
docker-compose exec backend npm run migrate
docker-compose exec backend npm run seed
docker-compose exec backend npm run create-agent
```

## Vérification

```bash
# Vérifier la connexion
cd backend
node -e "const Knex = require('knex'); const config = require('./knexfile'); const knex = Knex(config.development); knex.raw('SELECT 1').then(() => {console.log('✅ Connexion OK'); process.exit(0);}).catch(e => {console.error('❌ Erreur:', e.message); process.exit(1);});"
```

## Dépannage

### Erreur: ECONNREFUSED
- PostgreSQL n'est pas démarré
- Solution: Démarrer PostgreSQL ou utiliser Docker

### Erreur: password authentication failed
- Mauvais mot de passe dans .env
- Solution: Vérifier/corriger DB_PASSWORD dans .env

### Erreur: database does not exist
- Base de données non créée
- Solution: Créer avec `CREATE DATABASE agent_trading;`




