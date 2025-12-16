# 🎯 Prochaines Étapes - Guide d'Exécution

## Étape 1: Installation des Dépendances

```bash
cd backend
npm install
```

## Étape 2: Configuration

```bash
# Vérifier que .env existe
cat .env | head -5

# Si manquant, créer depuis template
cp env.template .env

# Éditer .env avec vos credentials Binance Testnet
# Minimum requis:
# - DB_PASSWORD
# - BINANCE_API_KEY (testnet)
# - BINANCE_API_SECRET (testnet)
```

## Étape 3: Base de Données

```bash
# Créer la base de données (si pas déjà fait)
createdb agent_trading

# Ou via psql
psql -U postgres
CREATE DATABASE agent_trading;
\q
```

## Étape 4: Migrations et Seeds

```bash
# Appliquer les migrations
npm run migrate

# Exécuter les seeds (crée user demo + agent + délégation)
npm run seed

# Générer la clé agent
npm run create-agent
```

**⚠️ IMPORTANT**: Sauvegardez la clé agent affichée!

## Étape 5: Démarrer le Backend

```bash
npm run dev
```

Le serveur démarre sur http://localhost:3000

## Étape 6: Frontend (Terminal séparé)

```bash
cd ../frontend
npm install
npm start
```

L'application démarre sur http://localhost:4200

## Étape 7: Utilisation

1. Ouvrir http://localhost:4200
2. Entrer:
   - **Agent API Key**: (celle affichée par `npm run create-agent`)
   - **User ID**: 1
   - **Agent ID**: 1
3. Approuver la délégation
4. Tester une proposition IA
5. Placer un ordre (dry-run d'abord!)

## Vérification Rapide

```bash
# Health check
curl http://localhost:3000/health

# Devrait retourner: {"status":"ok",...}
```

## En Cas d'Erreur

### Erreur de connexion DB
```bash
# Vérifier PostgreSQL tourne
psql -U postgres -c "SELECT version();"
```

### Erreur migrations
```bash
# Rollback et réessayer
npm run migrate:rollback
npm run migrate
```

### Erreur Binance
```bash
# Vérifier .env contient les clés
cat .env | grep BINANCE
```

## Alternative: Docker

Si vous préférez Docker:

```bash
# Depuis la racine du projet
docker-compose up --build

# Puis dans un autre terminal
docker-compose exec backend npm run migrate
docker-compose exec backend npm run seed
docker-compose exec backend npm run create-agent
```

---

📖 Guides complets:
- [START-KNEX.md](./START-KNEX.md) - Démarrage détaillé
- [DEPLOY.md](./DEPLOY.md) - Déploiement
- [QUICKSTART.md](./QUICKSTART.md) - Guide complet




