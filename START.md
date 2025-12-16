# 🚀 Démarrage Ultra-Rapide

## Installation en 3 Commandes

```bash
# 1. Backend
cd backend && npm install && cp env.template .env
# Éditer .env avec vos credentials Binance Testnet

# 2. Base de données
createdb agent_trading && npm run migrate

# 3. Initialisation (crée tout automatiquement)
npm run init
```

**Sauvegardez l'API key affichée!**

## Démarrer

```bash
# Terminal 1
cd backend && npm run dev

# Terminal 2  
cd frontend && npm install && npm start
```

## Utiliser

1. Ouvrir http://localhost:4200
2. Entrer les IDs affichés par `npm run init`
3. Approuver la délégation
4. Commencer à trader!

---

📖 Pour plus de détails: [INSTALLATION.md](./INSTALLATION.md)




