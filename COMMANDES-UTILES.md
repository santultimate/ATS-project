# 📋 Commandes Utiles - Agent Trading System

## 🔍 Vérification du Système

### Health Check
```bash
curl http://localhost:3000/health
```

### Vérifier PostgreSQL
```bash
pg_isready
psql -U yac_santara -d agent_trading -c "SELECT COUNT(*) FROM agents;"
```

## 🔑 Gestion des Agents

### Créer un Agent
```bash
curl -X POST http://localhost:3000/api/agents \
  -H "Content-Type: application/json" \
  -d '{"name": "Mon Nouveau Bot"}'
```

### Lister les Agents
```bash
curl http://localhost:3000/api/agents
```

### Générer Clé Agent
```bash
cd backend
npm run create-agent
```

## 👥 Gestion des Délégations

### Lister Délégations d'un User
```bash
curl "http://localhost:3000/api/delegations?userId=3"
```

### Approuver Délégation
```bash
curl -X PATCH http://localhost:3000/api/delegations/2/approve \
  -H "Content-Type: application/json" \
  -d '{"approved": true}'
```

### Révoquer Délégation
```bash
curl -X DELETE http://localhost:3000/api/delegations/2
```

## 🤖 IA - Propositions

### Obtenir Proposition IA
```bash
curl -X POST http://localhost:3000/api/ai/propose \
  -H "Content-Type: application/json" \
  -H "x-agent-key: 300c817c205f288c39cefe1ece1514ccc0eed7cbbdf684655cdf59ef4ff872f7" \
  -d '{"symbol": "BTCUSDT"}'
```

### Propositions Multiples
```bash
curl -X POST http://localhost:3000/api/ai/propose-multiple \
  -H "Content-Type: application/json" \
  -H "x-agent-key: VOTRE_CLE" \
  -d '{
    "userId": 3,
    "agentId": 3,
    "symbols": ["BTCUSDT", "ETHUSDT"]
  }'
```

## 📊 Trading

### Placer Ordre (Dry-Run)
```bash
curl -X POST http://localhost:3000/api/agents/3/trade \
  -H "Content-Type: application/json" \
  -H "x-agent-key: 300c817c205f288c39cefe1ece1514ccc0eed7cbbdf684655cdf59ef4ff872f7" \
  -d '{
    "userId": 3,
    "symbol": "BTCUSDT",
    "side": "BUY",
    "type": "MARKET",
    "quantity": 0.001,
    "dryRun": true
  }'
```

### Placer Ordre Réel (MARKET)
```bash
curl -X POST http://localhost:3000/api/agents/3/trade \
  -H "Content-Type: application/json" \
  -H "x-agent-key: 300c817c205f288c39cefe1ece1514ccc0eed7cbbdf684655cdf59ef4ff872f7" \
  -d '{
    "userId": 3,
    "symbol": "BTCUSDT",
    "side": "BUY",
    "type": "MARKET",
    "quantity": 0.001
  }'
```

### Placer Ordre LIMIT
```bash
curl -X POST http://localhost:3000/api/agents/3/trade \
  -H "Content-Type: application/json" \
  -H "x-agent-key: 300c817c205f288c39cefe1ece1514ccc0eed7cbbdf684655cdf59ef4ff872f7" \
  -d '{
    "userId": 3,
    "symbol": "BTCUSDT",
    "side": "BUY",
    "type": "LIMIT",
    "quantity": 0.001,
    "price": 50000
  }'
```

## 📝 Audit et Logs

### Voir Logs d'Audit
```bash
curl "http://localhost:3000/api/audit?userId=3&limit=10"
```

### Approbations en Attente
```bash
curl "http://localhost:3000/api/audit/pending-approvals?userId=3"
```

### Approuver un Ordre
```bash
curl -X POST http://localhost:3000/api/audit/1/approve \
  -H "Content-Type: application/json" \
  -d '{
    "approved": true,
    "userId": 3
  }'
```

## 💰 Balance

### Tous les Soldes
```bash
curl http://localhost:3000/api/balance
```

### Solde d'un Asset
```bash
curl http://localhost:3000/api/balance/USDT
```

## 🔔 Notifications

### Voir Notifications
```bash
curl "http://localhost:3000/api/notifications?userId=3"
```

### Marquer comme Lu
```bash
curl -X PATCH "http://localhost:3000/api/notifications/1/read?userId=3"
```

## 🗄️ Base de Données

### Voir Agents
```bash
psql -U yac_santara -d agent_trading -c "SELECT id, name, active FROM agents;"
```

### Voir Délégations
```bash
psql -U yac_santara -d agent_trading -c "SELECT id, user_id, agent_id, max_order_amount, daily_limit, approved_by_user FROM delegations;"
```

### Voir Ordres Récents
```bash
psql -U yac_santara -d agent_trading -c "SELECT request_id, status, estimated_cost, created_at FROM order_audit ORDER BY created_at DESC LIMIT 10;"
```

## 🔄 Redémarrage

### Backend
```bash
cd backend
# Arrêter: Ctrl+C ou
lsof -ti:3000 | xargs kill -9
# Redémarrer
npm run dev
```

### Frontend
```bash
cd frontend
# Arrêter: Ctrl+C ou
lsof -ti:4200 | xargs kill -9
# Redémarrer
npm start
```

## 🧹 Nettoyage

### Réinitialiser Base de Données
```bash
cd backend
npm run migrate:rollback
npm run migrate
npm run seed
npm run create-agent
```

### Vider Logs d'Audit
```bash
psql -U yac_santara -d agent_trading -c "TRUNCATE order_audit CASCADE;"
```

---

💡 **Astuce**: Sauvegardez ces commandes dans un fichier pour référence rapide!




