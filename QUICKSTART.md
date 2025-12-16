# Guide de Démarrage Rapide - Agent Trading System

## ⚠️ IMPORTANT - Sécurité

**AVANT DE COMMENCER**, assurez-vous de :
1. ✅ Utiliser Binance **Testnet** pour les tests
2. ✅ Créer une API key avec **Spot Trading uniquement** (NE PAS activer Withdraw!)
3. ✅ Configurer **IP Whitelist** sur Binance
4. ✅ Utiliser un **sous-compte** ou **testnet**, pas votre compte principal

## Installation Rapide

### 1. Prérequis

- Node.js 18+ et npm
- PostgreSQL 14+
- Angular CLI 17+ (`npm install -g @angular/cli`)
- Compte Binance (ou Testnet)

### 2. Configuration de la Base de Données

```bash
# Créer la base de données PostgreSQL
createdb agent_trading

# Ou via psql
psql -U postgres
CREATE DATABASE agent_trading;
\q
```

### 3. Configuration Backend

```bash
cd backend

# Installer les dépendances
npm install

# Copier le template d'environnement
cp env.template .env

# Éditer .env avec vos credentials
# IMPORTANT: Utilisez BINANCE_TESTNET=true pour les tests!
```

**Configuration `.env` minimale :**
```env
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:4200

DB_HOST=localhost
DB_PORT=5432
DB_NAME=agent_trading
DB_USER=postgres
DB_PASSWORD=votre_mot_de_passe

JWT_SECRET=votre_secret_jwt_changez_en_production
BCRYPT_ROUNDS=12

# Binance Testnet (RECOMMANDÉ pour les tests)
BINANCE_TESTNET=true
BINANCE_API_KEY=votre_cle_api_testnet
BINANCE_API_SECRET=votre_secret_testnet

SERVER_IP=127.0.0.1
LOG_LEVEL=info
```

### 4. Initialiser la Base de Données

```bash
cd backend
npm run migrate
```

### 5. Configuration Frontend

```bash
cd frontend

# Installer les dépendances
npm install
```

### 6. Obtenir les Clés Binance Testnet

1. Aller sur https://testnet.binance.vision/
2. Créer un compte testnet
3. Aller dans "API Management"
4. Créer une nouvelle clé API
5. **Permissions**: Spot Trading uniquement
6. Copier API Key et Secret dans votre `.env`

## Démarrage

### Terminal 1 - Backend

```bash
cd backend
npm run dev
```

Le serveur démarre sur http://localhost:3000

### Terminal 2 - Frontend

```bash
cd frontend
npm start
```

L'application démarre sur http://localhost:4200

## Premiers Pas

### 1. Créer un Agent IA

```bash
curl -X POST http://localhost:3000/api/agents \
  -H "Content-Type: application/json" \
  -d '{"name": "Mon Bot Trading"}'
```

**⚠️ IMPORTANT**: Sauvegardez l'`api_key` retourné - il ne sera plus affiché!

### 2. Créer un User (via SQL ou endpoint)

```sql
-- Via psql
psql -d agent_trading

INSERT INTO users (email, password_hash) 
VALUES ('user@example.com', '$2b$12$...'); 
-- Utilisez bcrypt pour hasher le mot de passe

-- Récupérer l'ID créé
SELECT id FROM users WHERE email = 'user@example.com';
```

### 3. Créer une Délégation

```bash
curl -X POST http://localhost:3000/api/delegations \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": 1,
    "agent_id": 1,
    "scope": "spot:trade",
    "max_order_amount": 100,
    "daily_limit": 1000,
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

### 5. Utiliser le Dashboard

1. Ouvrir http://localhost:4200
2. Entrer :
   - Agent API Key (créé à l'étape 1)
   - User ID (créé à l'étape 2)
   - Agent ID (généralement 1)
3. Cliquer sur "Get AI Proposal" pour obtenir une suggestion
4. Approuver et exécuter les ordres

## Test Complet du Flux

### 1. Vérifier le Solde

```bash
curl http://localhost:3000/api/balance
```

### 2. Obtenir une Proposition IA

```bash
curl -X POST http://localhost:3000/api/ai/propose \
  -H "Content-Type: application/json" \
  -d '{
    "userId": 1,
    "agentId": 1,
    "symbol": "BTCUSDT"
  }'
```

### 3. Placer un Ordre (via Agent)

```bash
curl -X POST http://localhost:3000/api/agents/1/trade \
  -H "Content-Type: application/json" \
  -H "x-agent-key: votre_api_key_agent" \
  -d '{
    "userId": 1,
    "symbol": "BTCUSDT",
    "side": "BUY",
    "type": "MARKET",
    "quantity": 0.001
  }'
```

### 4. Vérifier les Logs d'Audit

```bash
curl "http://localhost:3000/api/audit?userId=1"
```

## Checklist de Sécurité

Avant de passer en production :

- [ ] Utiliser HTTPS
- [ ] Changer tous les secrets par défaut
- [ ] Configurer IP whitelist sur Binance
- [ ] Désactiver withdraw sur la clé API
- [ ] Utiliser un sous-compte Binance
- [ ] Configurer monitoring et alertes
- [ ] Mettre en place backups de la DB
- [ ] Tester en dry-run sur testnet
- [ ] Review du code de sécurité
- [ ] Configurer authentification JWT pour users

## Dépannage

### Erreur de connexion à la base de données

```bash
# Vérifier que PostgreSQL tourne
psql -U postgres -d agent_trading

# Vérifier les variables d'environnement
cd backend
cat .env
```

### Binance client non initialisé

Vérifier que `BINANCE_API_KEY` et `BINANCE_API_SECRET` sont dans `.env`

### Erreur CORS

Vérifier que `FRONTEND_URL` dans `.env` correspond à l'URL du frontend

### Logs

Les logs sont dans `backend/logs/` :
- `combined.log` - Tous les logs
- `error.log` - Erreurs uniquement

## Support

Pour toute question :
1. Vérifier les logs dans `backend/logs/`
2. Vérifier la table `order_audit` pour les erreurs
3. Vérifier les notifications dans la table `notifications`

## Prochaines Étapes

1. Tester avec de petits montants sur testnet
2. Configurer des stratégies IA personnalisées
3. Mettre en place monitoring avancé
4. Ajouter authentification JWT pour users
5. Configurer notifications email/push




