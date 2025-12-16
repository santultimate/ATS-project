# Guide d'Installation Complète - Agent Trading System

## 🎯 Version Unique et Complète

Ce guide vous permet d'installer et de démarrer le système complet en quelques minutes.

## Prérequis

- **Node.js 18+** et npm
- **PostgreSQL 14+**
- **Angular CLI 17+** (`npm install -g @angular/cli`)
- **Compte Binance Testnet** (recommandé pour les tests)

## Installation en 5 Étapes

### Étape 1: Cloner/Préparer le Projet

```bash
cd "Agent trading"
```

### Étape 2: Configuration Backend

```bash
cd backend

# Installer les dépendances
npm install

# Copier le template d'environnement
cp env.template .env

# Éditer .env avec vos credentials
nano .env  # ou votre éditeur préféré
```

**Configuration minimale `.env`:**
```env
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:4200

DB_HOST=localhost
DB_PORT=5432
DB_NAME=agent_trading
DB_USER=postgres
DB_PASSWORD=votre_mot_de_passe

JWT_SECRET=change_this_secret_in_production
BCRYPT_ROUNDS=12

# Binance Testnet (RECOMMANDÉ)
BINANCE_TESTNET=true
BINANCE_API_KEY=votre_cle_testnet
BINANCE_API_SECRET=votre_secret_testnet

SERVER_IP=127.0.0.1
LOG_LEVEL=info
```

### Étape 3: Configuration Base de Données

```bash
# Créer la base de données PostgreSQL
createdb agent_trading

# Ou via psql
psql -U postgres
CREATE DATABASE agent_trading;
\q

# Exécuter les migrations
npm run migrate
```

### Étape 4: Initialisation Complète

```bash
# Créer automatiquement: User + Agent + Délégation
npm run init

# Ou avec paramètres personnalisés
npm run init -- test@example.com password123 "Mon Bot Trading"
```

Ce script créera:
- ✅ Un utilisateur (email/password)
- ✅ Un agent avec API key (à sauvegarder!)
- ✅ Une délégation configurée

**⚠️ IMPORTANT**: Sauvegardez l'API key affichée!

### Étape 5: Configuration Frontend

```bash
cd ../frontend

# Installer les dépendances
npm install
```

## Démarrage

### Terminal 1 - Backend

```bash
cd backend
npm run dev
```

Le serveur démarre sur **http://localhost:3000**

### Terminal 2 - Frontend

```bash
cd frontend
npm start
```

L'application démarre sur **http://localhost:4200**

## Vérification

### 1. Health Check

```bash
curl http://localhost:3000/health
```

Devrait retourner:
```json
{
  "status": "ok",
  "timestamp": "...",
  "binance_initialized": true
}
```

### 2. Ouvrir le Dashboard

1. Ouvrir http://localhost:4200
2. Entrer:
   - **Agent API Key**: (celle affichée par `npm run init`)
   - **User ID**: (affiché par `npm run init`)
   - **Agent ID**: (affiché par `npm run init`)

## Configuration Binance Testnet

### 1. Obtenir les Clés Testnet

1. Aller sur https://testnet.binance.vision/
2. Créer un compte testnet
3. Aller dans "API Management"
4. Créer une nouvelle clé API
5. **Permissions**: Spot Trading uniquement
6. Copier API Key et Secret dans `.env`

### 2. Sécurité

⚠️ **OBLIGATOIRE**:
- ✅ Désactiver "Withdraw" sur la clé API
- ✅ Activer IP Whitelist (ajouter votre IP serveur)
- ✅ Utiliser Testnet pour les tests
- ✅ Utiliser un sous-compte pour la production

## Utilisation Rapide

### Approuver la Délégation

```bash
# Remplacer DELEGATION_ID par l'ID affiché
curl -X PATCH http://localhost:3000/api/delegations/DELEGATION_ID/approve \
  -H "Content-Type: application/json" \
  -d '{"approved": true}'
```

### Obtenir une Proposition IA

```bash
# Remplacer API_KEY, USER_ID, AGENT_ID
curl -X POST http://localhost:3000/api/ai/propose \
  -H "Content-Type: application/json" \
  -H "x-agent-key: API_KEY" \
  -d '{
    "userId": USER_ID,
    "agentId": AGENT_ID,
    "symbol": "BTCUSDT"
  }'
```

### Placer un Ordre (Dry-Run)

```bash
curl -X POST http://localhost:3000/api/agents/AGENT_ID/trade \
  -H "Content-Type: application/json" \
  -H "x-agent-key: API_KEY" \
  -d '{
    "userId": USER_ID,
    "symbol": "BTCUSDT",
    "side": "BUY",
    "type": "MARKET",
    "quantity": 0.001,
    "dryRun": true
  }'
```

## Structure du Projet

```
Agent trading/
├── backend/              # API Node/Express + PostgreSQL
│   ├── server.js        # Serveur principal
│   ├── models/          # Modèles DB (Agent, User, Delegation, etc.)
│   ├── routes/          # Routes API
│   ├── services/        # Services (Binance, IA, Logger)
│   ├── middleware/       # Middleware (auth, validation)
│   ├── database/        # Schéma SQL
│   └── scripts/         # Scripts utilitaires
│
├── frontend/            # Dashboard Angular
│   └── src/
│       └── app/
│           ├── components/
│           │   └── agent-dashboard/
│           └── services/
│
├── README.md            # Documentation principale
├── QUICKSTART.md        # Guide de démarrage rapide
├── API.md               # Documentation API
└── SECURITY.md          # Guide de sécurité
```

## Dépannage

### Erreur de Connexion à la DB

```bash
# Vérifier que PostgreSQL tourne
psql -U postgres -d agent_trading

# Vérifier les variables d'environnement
cd backend
cat .env | grep DB_
```

### Binance Client Non Initialisé

Vérifier que `BINANCE_API_KEY` et `BINANCE_API_SECRET` sont dans `.env`

### Erreur CORS

Vérifier que `FRONTEND_URL` dans `.env` correspond à l'URL du frontend

### Logs

Les logs sont dans `backend/logs/`:
- `combined.log` - Tous les logs
- `error.log` - Erreurs uniquement

## Prochaines Étapes

1. ✅ Tester avec de petits montants sur testnet
2. ✅ Configurer des stratégies IA personnalisées
3. ✅ Mettre en place monitoring avancé
4. ✅ Ajouter authentification JWT pour users
5. ✅ Configurer notifications email/push

## Support

- 📖 Documentation API: `API.md`
- 🔐 Guide de sécurité: `SECURITY.md`
- 🚀 Démarrage rapide: `QUICKSTART.md`
- 📝 README principal: `README.md`

## Checklist de Déploiement

Avant de passer en production:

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

---

**🎉 Félicitations! Votre système est prêt à être utilisé.**




