# Server Simple - Version avec LowDB

Version simplifiée du serveur de trading avec stockage JSON (lowdb) pour tests rapides sans PostgreSQL.

## 🚀 Installation Rapide

```bash
cd server-simple
npm install
cp .env.example .env
# Éditer .env avec vos credentials Binance Testnet
```

## ⚙️ Configuration

Éditer `.env`:
```env
PORT=3000
BINANCE_USE_TESTNET=true
BINANCE_API_KEY=your_testnet_api_key
BINANCE_API_SECRET=your_testnet_api_secret
```

## 📦 Initialisation

```bash
# Créer un agent et délégation de test
npm run init-db
```

Cela créera:
- Un agent avec API key (à sauvegarder!)
- Une délégation de test
- Un user ID de test

## 🏃 Démarrage

```bash
npm start
# ou
npm run dev  # avec nodemon
```

## 📁 Structure des Données

Les données sont stockées dans `data/db.json`:
- `agents`: Liste des agents
- `delegations`: Délégations utilisateur-agent
- `order_audit`: Logs de tous les ordres
- `users`: Utilisateurs (optionnel)

## 🔧 Utilisation

### 1. Créer un Agent

```bash
curl -X POST http://localhost:3000/api/agents \
  -H "Content-Type: application/json" \
  -d '{"name": "Mon Bot"}'
```

**⚠️ Sauvegardez l'API key retournée!**

### 2. Créer une Délégation

```bash
curl -X POST http://localhost:3000/api/delegations \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "user_1",
    "agent_id": "agent_id_here",
    "max_order_amount": 100,
    "daily_limit": 1000,
    "instruments_allowed": ["BTCUSDT"]
  }'
```

### 3. Approuver la Délégation

```bash
curl -X PATCH http://localhost:3000/api/delegations/delegation_id/approve \
  -H "Content-Type: application/json" \
  -d '{"approved": true}'
```

### 4. Obtenir une Proposition IA

```bash
curl -X POST http://localhost:3000/api/ai/propose \
  -H "Content-Type: application/json" \
  -H "x-agent-key: your_api_key" \
  -d '{"symbol": "BTCUSDT"}'
```

### 5. Placer un Ordre (Dry-Run)

```bash
curl -X POST http://localhost:3000/api/agents/agent_id/trade \
  -H "Content-Type: application/json" \
  -H "x-agent-key: your_api_key" \
  -d '{
    "userId": "user_1",
    "symbol": "BTCUSDT",
    "side": "BUY",
    "type": "MARKET",
    "quantity": 0.001,
    "dryRun": true
  }'
```

### 6. Placer un Ordre Réel

```bash
curl -X POST http://localhost:3000/api/agents/agent_id/trade \
  -H "Content-Type: application/json" \
  -H "x-agent-key: your_api_key" \
  -d '{
    "userId": "user_1",
    "symbol": "BTCUSDT",
    "side": "BUY",
    "type": "MARKET",
    "quantity": 0.001
  }'
```

## ⚠️ Limitations

- **LowDB est pour les tests uniquement** - Ne pas utiliser en production
- Pas de transactions ACID
- Pas de concurrence optimisée
- Pas de backup automatique
- Performance limitée avec beaucoup de données

## 🔄 Migration vers PostgreSQL

Pour migrer vers PostgreSQL (production), utilisez le système complet dans `/backend` qui utilise PostgreSQL.

## 📊 Health Check

```bash
curl http://localhost:3000/health
```

## 🔐 Sécurité

⚠️ **IMPORTANT**: 
- Utilisez uniquement Binance Testnet pour les tests
- Ne jamais commit `.env` ou `data/db.json`
- Désactiver "withdraw" sur la clé API
- Configurer IP whitelist sur Binance

Voir `SECURITY.md` dans le dossier racine pour plus de détails.




