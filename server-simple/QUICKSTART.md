# Quick Start - Server Simple (LowDB)

## Installation en 3 étapes

### 1. Installation

```bash
cd server-simple
npm install
```

### 2. Configuration

Créer un fichier `.env`:

```bash
cat > .env << EOF
PORT=3000
JWT_SECRET=change_this_in_production
BINANCE_USE_TESTNET=true
BINANCE_API_KEY=your_testnet_api_key_here
BINANCE_API_SECRET=your_testnet_api_secret_here
EOF
```

**Important**: Remplacer `your_testnet_api_key_here` et `your_testnet_api_secret_here` par vos vraies clés Binance Testnet.

### 3. Initialisation et Démarrage

```bash
# Créer un agent et délégation de test
npm run init-db

# Démarrer le serveur
npm start
```

## Test Rapide

### 1. Vérifier que le serveur tourne

```bash
curl http://localhost:3000/health
```

### 2. Utiliser l'agent créé par init-db

Le script `init-db` affiche:
- L'API key de l'agent (à sauvegarder!)
- L'ID de l'agent
- L'ID de la délégation
- Le user_id de test

### 3. Approuver la délégation

```bash
# Remplacer DELEGATION_ID par l'ID affiché
curl -X PATCH http://localhost:3000/api/delegations/DELEGATION_ID/approve \
  -H "Content-Type: application/json" \
  -d '{"approved": true}'
```

### 4. Tester une proposition IA

```bash
# Remplacer API_KEY par la clé affichée
curl -X POST http://localhost:3000/api/ai/propose \
  -H "Content-Type: application/json" \
  -H "x-agent-key: API_KEY" \
  -d '{"symbol": "BTCUSDT"}'
```

### 5. Tester un ordre (dry-run)

```bash
# Remplacer AGENT_ID et API_KEY
curl -X POST http://localhost:3000/api/agents/AGENT_ID/trade \
  -H "Content-Type: application/json" \
  -H "x-agent-key: API_KEY" \
  -d '{
    "userId": "user_1",
    "symbol": "BTCUSDT",
    "side": "BUY",
    "type": "MARKET",
    "quantity": 0.001,
    "dryRun": true
  }'
```

## Structure des Fichiers

```
server-simple/
├── index.js              # Serveur principal
├── package.json          # Dépendances
├── .env                  # Configuration (à créer)
├── models/
│   └── db.js            # LowDB storage
├── services/
│   ├── binanceClient.js # Client Binance
│   └── aiStrategy.js    # Stratégie IA
├── routes/
│   ├── agentOrders.js   # Routes trading
│   ├── agents.js        # Routes agents
│   └── delegations.js   # Routes délégations
├── middleware/
│   └── authAgent.js     # Authentification
├── utils/
│   └── helpers.js       # Helpers
└── scripts/
    └── init-db.js       # Script d'init
```

## Données Stockées

Toutes les données sont dans `data/db.json`:
- Agents créés
- Délégations
- Logs d'audit des ordres

⚠️ **Ne pas commit ce fichier** - Il contient des données sensibles!

## Prochaines Étapes

1. Tester avec de petits montants sur testnet
2. Migrer vers PostgreSQL pour la production (voir `/backend`)
3. Intégrer avec le frontend Angular (voir `/frontend`)

## Support

Pour plus d'informations:
- Documentation API: `/API.md`
- Guide de sécurité: `/SECURITY.md`
- README principal: `/README.md`




