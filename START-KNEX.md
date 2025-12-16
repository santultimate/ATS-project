# 🚀 Démarrage Rapide avec Knex

## Installation en 4 Étapes

### 1. Installer les Dépendances

```bash
cd backend
npm install
```

### 2. Configurer l'Environnement

```bash
cp env.template .env
# Éditer .env avec vos credentials Binance Testnet
```

### 3. Base de Données

```bash
# Créer la base de données
createdb agent_trading

# Migrations
npm run migrate

# Seeds (crée user demo + agent + délégation)
npm run seed

# Générer la clé agent
npm run create-agent
```

**⚠️ IMPORTANT**: Sauvegardez la clé agent affichée!

### 4. Démarrer

```bash
# Backend
npm run dev

# Frontend (dans un autre terminal)
cd ../frontend
npm install
npm start
```

## Utilisation

1. Ouvrir http://localhost:4200
2. Entrer:
   - **Agent API Key**: (celle affichée par `npm run create-agent`)
   - **User ID**: 1 (demo_user)
   - **Agent ID**: 1 (demo_agent)
3. Approuver la délégation via API ou dashboard
4. Commencer à trader!

## Commandes Utiles

```bash
# Migrations
npm run migrate              # Appliquer migrations
npm run migrate:rollback     # Rollback dernière migration

# Seeds
npm run seed                 # Réinitialiser avec données demo

# Agent
npm run create-agent         # Générer nouvelle clé agent
```

## Structure Knex

- **Migrations**: `backend/migrations/`
- **Seeds**: `backend/seeds/`
- **Config**: `backend/knexfile.js`

## Docker (Optionnel)

```bash
# Depuis la racine
docker-compose up --build

# Migrations dans le container
docker-compose exec backend npm run migrate
docker-compose exec backend npm run seed
docker-compose exec backend npm run create-agent
```

---

📖 Pour plus de détails: [DEPLOY.md](./DEPLOY.md)




