# ⚡ Référence Rapide

## 🔑 Clé Agent Actuelle

```
300c817c205f288c39cefe1ece1514ccc0eed7cbbdf684655cdf59ef4ff872f7
```

## 📊 IDs Actuels

- **User ID**: 3
- **Agent ID**: 3  
- **Delegation ID**: 2

## 🌐 URLs

- Backend: http://localhost:3000
- Frontend: http://localhost:4200
- Health: http://localhost:3000/health

## 🚀 Commandes Essentielles

### Démarrer Backend
```bash
cd backend && npm run dev
```

### Démarrer Frontend
```bash
cd frontend && npm start
```

### Migrations
```bash
cd backend
npm run migrate      # Appliquer
npm run migrate:rollback  # Rollback
npm run seed         # Seeds
npm run create-agent # Générer clé
```

## 🧪 Test Rapide

```bash
# Health
curl http://localhost:3000/health

# Proposition IA
curl -X POST http://localhost:3000/api/ai/propose \
  -H "Content-Type: application/json" \
  -H "x-agent-key: 300c817c205f288c39cefe1ece1514ccc0eed7cbbdf684655cdf59ef4ff872f7" \
  -d '{"symbol": "BTCUSDT"}'
```

## 📚 Documentation

- [INFO-CONNEXION.md](./INFO-CONNEXION.md) - Infos complètes
- [COMMANDES-UTILES.md](./COMMANDES-UTILES.md) - Toutes les commandes
- [API.md](./API.md) - Documentation API
- [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) - Dépannage




