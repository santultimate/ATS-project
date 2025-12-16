# Agent Trading System - Trading Automatisé avec IA

Système sécurisé de trading automatisé avec agents IA pour Binance, incluant délégations, audit immuable, et système d'approbation.

## ⚠️ Sécurité - À LIRE AVANT TOUT

### Principes de Sécurité

1. **Jamais de credentials dans le frontend** - Les clés Binance restent côté serveur en ENV
2. **Désactiver "withdraw"** - La clé Binance doit avoir uniquement Spot Trading (ou Futures selon besoin)
3. **IP Whitelist** - Restreindre la clé aux IP de ton serveur
4. **Sous-compte/Testnet** - Utiliser un sous-compte Binance ou testnet pour l'IA, pas le compte principal
5. **Limites & Scopes** - Définir max_order_amount, daily_limit, instruments_allowed
6. **Audit immuable** - Log des ordres (payload + who + agent) et notifications
7. **Mode simulation** - Dry-run sur testnet avant la prod
8. **Approvals** - Ordres supérieurs à un seuil demandent approbation humaine

## Architecture

```
Frontend (Angular) → Backend (Node/Express) → Service IA → Binance API
                                    ↓
                              PostgreSQL DB
```

### Composants Principaux

- **Frontend Angular**: Dashboard interactif pour gérer agents, délégations et ordres
- **Backend Express**: API REST sécurisée avec authentification agent
- **PostgreSQL**: Base de données relationnelle pour agents, users, délégations, audit
- **Service IA**: Stratégie MA Crossover pour proposer des ordres
- **Binance API**: Intégration testnet/production pour exécution des ordres

### Composants

- **Frontend Angular**: Dashboard agent, vue du solde, délégations, acceptation/revocation, log orders, bouton approve
- **Backend Node/Express**: Endpoints pour créer délégation, auth agent (API key), vérifier solde, générer propositions d'ordre (IA), exécuter ordre via Binance SDK
- **Service IA**: Génère propositions d'ordres (recommande) → backend exécute seulement si délégation & checks ok
- **Broker (Binance)**: Accès via API key (server-side). Tester d'abord sur Testnet

## 🚀 Démarrage Rapide

### Installation Complète en 5 Étapes

**Consultez le guide complet: [INSTALLATION.md](./INSTALLATION.md)**

```bash
# 1. Backend
cd backend
npm install
cp env.template .env
# Éditer .env avec vos credentials Binance Testnet

# 2. Base de données
createdb agent_trading
npm run migrate

# 3. Initialisation complète (User + Agent + Délégation)
npm run init

# 4. Frontend
cd ../frontend
npm install

# 5. Démarrer
# Terminal 1: cd backend && npm run dev
# Terminal 2: cd frontend && npm start
```

**⚠️ IMPORTANT**: Sauvegardez l'API key affichée par `npm run init`!

### Guides Disponibles

- 📖 **[INSTALLATION.md](./INSTALLATION.md)** - Guide d'installation complet
- 🚀 **[QUICKSTART.md](./QUICKSTART.md)** - Démarrage rapide détaillé
- 📚 **[API.md](./API.md)** - Documentation API complète
- 🔐 **[SECURITY.md](./SECURITY.md)** - Guide de sécurité

## Installation Détaillée

### Prérequis

- Node.js 18+
- PostgreSQL 14+
- Angular CLI 17+
- Compte Binance (ou Testnet)

### Backend

```bash
cd backend
npm install
cp env.template .env
# Éditer .env avec tes credentials
```

### Base de données

```bash
# Option 1: Script automatique
cd backend
./scripts/init-db.sh

# Option 2: Manuel
createdb agent_trading
npm run migrate
```

### Frontend

```bash
cd frontend
npm install
```

## Configuration Binance

### 1. Créer un sous-compte ou utiliser Binance Testnet

- Testnet: https://testnet.binance.vision/
- Sous-compte: Via Binance Dashboard

### 2. Générer une API Key

1. Aller dans API Management
2. Créer une nouvelle clé
3. **Permissions**: Spot Trading uniquement (NE PAS activer Withdraw!)
4. **IP Whitelist**: Ajouter l'IP de ton serveur
5. Copier API Key et Secret

### 3. Configurer le backend

Éditer `.env`:
```env
BINANCE_TESTNET=true
BINANCE_API_KEY=ta_cle_api
BINANCE_API_SECRET=ton_secret
```

## Démarrage

### Backend

```bash
cd backend
npm run dev  # ou npm start pour production
```

Le serveur démarre sur http://localhost:3000

### Frontend

```bash
cd frontend
ng serve
```

L'application démarre sur http://localhost:4200

## Utilisation

### 1. Créer un Agent IA

```bash
curl -X POST http://localhost:3000/api/agents \
  -H "Content-Type: application/json" \
  -d '{"name": "My Trading Bot"}'
```

Réponse contient `api_key` - **SAUVER CETTE CLÉ**, elle ne sera plus affichée!

### 2. Créer un User

```bash
# Via script (recommandé)
cd backend
node scripts/create-user.js user@example.com password123

# Ou via SQL
psql -d agent_trading
INSERT INTO users (email, password_hash) 
VALUES ('user@example.com', '$2b$12$...'); -- Utiliser bcrypt pour hasher
```

### 3. Créer une Délégation

```bash
curl -X POST http://localhost:3000/api/delegations \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": 1,
    "agent_id": 1,
    "scope": "spot:trade",
    "max_order_amount": 1000,
    "daily_limit": 10000,
    "instruments_allowed": ["BTCUSDT", "ETHUSDT"],
    "auto_execute": false,
    "require_approval_threshold": 0.5
  }'
```

### 4. Approuver la Délégation

```bash
curl -X PATCH http://localhost:3000/api/delegations/1/approve \
  -H "Content-Type: application/json" \
  -d '{"approved": true}'
```

### 5. Utiliser l'Agent pour Trader

#### Via Dashboard Angular

1. Ouvrir http://localhost:4200
2. Entrer l'API key de l'agent
3. Configurer User ID et Agent ID
4. Demander une proposition IA
5. Exécuter ou approuver l'ordre

#### Via API Directe

```bash
curl -X POST http://localhost:3000/api/agents/1/trade \
  -H "Content-Type: application/json" \
  -H "x-agent-key: ak_ton_api_key_ici" \
  -d '{
    "userId": 1,
    "symbol": "BTCUSDT",
    "side": "BUY",
    "type": "MARKET",
    "quantity": 0.001
  }'
```

### 6. Obtenir une Proposition IA

```bash
curl -X POST http://localhost:3000/api/ai/propose \
  -H "Content-Type: application/json" \
  -H "x-agent-key: ak_ton_api_key_ici" \
  -d '{
    "userId": 1,
    "agentId": 1,
    "symbol": "BTCUSDT",
    "options": {
      "timeframe": "1h",
      "minConfidence": 0.6
    }
  }'
```

## Stratégie IA

Le service IA utilise une stratégie **Moving Average Crossover** avec RSI:

- **Short MA** (50 périodes) vs **Long MA** (200 périodes)
- **RSI** pour confirmation (éviter overbought/oversold)
- **Confidence** basée sur la différence des MA et RSI
- Propose BUY/SELL/HOLD selon les signaux

## Endpoints API

### Agents
- `GET /api/agents` - Liste des agents
- `POST /api/agents` - Créer un agent
- `GET /api/agents/:id` - Détails d'un agent
- `PATCH /api/agents/:id/status` - Activer/désactiver

### Délégations
- `GET /api/delegations?userId=X` - Liste des délégations
- `POST /api/delegations` - Créer une délégation
- `PATCH /api/delegations/:id/approve` - Approuver
- `DELETE /api/delegations/:id` - Révoquer

### Ordres (nécessite auth agent)
- `POST /api/agents/:agentId/trade` - Placer un ordre

### IA
- `POST /api/ai/propose` - Obtenir une proposition
- `POST /api/ai/propose-multiple` - Propositions multiples

### Audit
- `GET /api/audit?userId=X` - Logs d'audit
- `GET /api/audit/pending-approvals?userId=X` - Approbations en attente
- `POST /api/audit/:id/approve` - Approuver un ordre

### Notifications
- `GET /api/notifications?userId=X` - Liste des notifications
- `PATCH /api/notifications/:id/read` - Marquer comme lu

### Balance
- `GET /api/balance` - Tous les soldes
- `GET /api/balance/:asset` - Solde d'un asset

## Checklist de Déploiement

- [ ] Créer sous-compte ou utiliser Binance Testnet
- [ ] Générer API key (trading only), désactiver withdraw
- [ ] Configurer IP whitelist sur Binance
- [ ] Déployer backend sur serveur (IP fixe)
- [ ] Stocker clés en ENV (jamais dans le code!)
- [ ] Créer agent & délégation dans DB
- [ ] Tester en dry_run puis sur testnet
- [ ] Activer auto-execution seulement après backtests
- [ ] Configurer monitoring & notifications
- [ ] Mettre en place backups de la DB
- [ ] Configurer logs rotation
- [ ] Review sécurité avant prod

## Sécurité Avancée

### Rate Limiting
- API générale: 100 req/15min
- Endpoints agents: 60 req/min

### Monitoring
- Logs Winston dans `backend/logs/`
- Audit trail complet dans `order_audit`
- Notifications pour chaque action importante

### Recommandations
- Utiliser HTTPS en production
- Implémenter authentification JWT pour les users
- Chiffrer les credentials Binance en DB
- Mettre en place alertes pour anomalies
- Backup régulier de la DB

## Risques Légaux

- Autoriser un agent (même IA) à trader engage ta responsabilité
- Mettre en place contrat/conditions d'utilisation
- Vérifier obligations KYC/AML selon ton pays
- Conserver preuves d'autorisation (logs, UI consent)

## Support

Pour toute question ou problème, vérifier:
1. Les logs dans `backend/logs/`
2. La table `order_audit` pour les erreurs
3. Les notifications dans la table `notifications`

## License

ISC

