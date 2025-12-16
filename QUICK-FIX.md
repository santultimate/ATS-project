# ⚡ Solution Rapide - PostgreSQL

## Option la Plus Rapide: Docker PostgreSQL

Si Docker est disponible:

```bash
# Démarrer PostgreSQL seul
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

**Puis mettre à jour `.env`:**
```env
DB_PASSWORD=postgres
```

**Puis exécuter:**
```bash
cd backend
npm run migrate
npm run seed
npm run create-agent
npm run dev
```

## Alternative: Installer PostgreSQL

**macOS (Homebrew):**
```bash
brew install postgresql@14
brew services start postgresql@14
createdb agent_trading
```

**Puis mettre à jour `.env` avec votre mot de passe PostgreSQL.**

## Vérification Rapide

```bash
# Tester la connexion
cd backend
node -e "
const Knex = require('knex');
const config = require('./knexfile');
const knex = Knex(config.development);
knex.raw('SELECT 1')
  .then(() => {
    console.log('✅ Connexion PostgreSQL OK!');
    process.exit(0);
  })
  .catch(e => {
    console.error('❌ Erreur:', e.message);
    console.log('💡 Vérifiez que PostgreSQL est démarré et .env est correct');
    process.exit(1);
  });
"
```

---

Une fois PostgreSQL configuré, suivez [NEXT-STEPS.md](./NEXT-STEPS.md)




