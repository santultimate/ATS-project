# 🔑 Informations de Connexion - Agent Trading System

## ✅ Système Opérationnel

Le système est **100% fonctionnel** et prêt à être utilisé!

## 🔐 Clé Agent (IMPORTANT!)

```
300c817c205f288c39cefe1ece1514ccc0eed7cbbdf684655cdf59ef4ff872f7
```

**⚠️ SAUVEGARDEZ CETTE CLÉ - Elle ne sera plus affichée!**

Cette clé est utilisée dans le header `x-agent-key` pour authentifier l'agent.

## 📊 Identifiants Demo

- **User ID**: `3`
- **Agent ID**: `3`
- **Delegation ID**: `2`
- **Username**: `demo_user`
- **Email**: `demo@example.com`
- **Password**: `demo_pass`

## 🌐 URLs

- **Backend API**: http://localhost:3000
- **Frontend Dashboard**: http://localhost:4200
- **Health Check**: http://localhost:3000/health

## 🚀 Utilisation

### 1. Ouvrir le Dashboard

Ouvrir http://localhost:4200 dans votre navigateur.

### 2. Configurer le Dashboard

Entrer dans les champs:
- **Agent API Key**: `300c817c205f288c39cefe1ece1514ccc0eed7cbbdf684655cdf59ef4ff872f7`
- **User ID**: `3`
- **Agent ID**: `3`

### 3. Approuver la Délégation

Avant de pouvoir trader, vous devez approuver la délégation:

```bash
curl -X PATCH http://localhost:3000/api/delegations/2/approve \
  -H "Content-Type: application/json" \
  -d '{"approved": true}'
```

Ou via le dashboard Angular.

### 4. Configurer Binance Testnet

Éditer `backend/.env` et ajouter vos clés Binance Testnet:

```env
BINANCE_TESTNET=true
BINANCE_API_KEY=votre_cle_testnet
BINANCE_API_SECRET=votre_secret_testnet
```

Puis redémarrer le backend.

### 5. Tester

#### Proposition IA
```bash
curl -X POST http://localhost:3000/api/ai/propose \
  -H "Content-Type: application/json" \
  -H "x-agent-key: 300c817c205f288c39cefe1ece1514ccc0eed7cbbdf684655cdf59ef4ff872f7" \
  -d '{"symbol": "BTCUSDT"}'
```

#### Ordre Dry-Run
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

## 📝 Limites de la Délégation Demo

- **Max Order Amount**: $200
- **Daily Limit**: $1000
- **Instruments Allowed**: BTCUSDT, ETHUSDT, BNBUSDT
- **Require Approval**: Oui (pour ordres > $300)
- **Auto Execute**: Non

## ⚠️ Sécurité

- ✅ Utilisez uniquement Binance **Testnet** pour les tests
- ✅ Ne jamais commit la clé agent dans Git
- ✅ Désactiver "withdraw" sur la clé API Binance
- ✅ Configurer IP whitelist sur Binance
- ✅ Tester en dry-run avant ordres réels

## 🆘 En Cas de Problème

Consultez [TROUBLESHOOTING.md](./TROUBLESHOOTING.md)

---

**🎉 Bon trading!**




