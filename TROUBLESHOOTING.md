# 🔧 Dépannage - Problèmes Courants

## Port 3000 Déjà Utilisé (EADDRINUSE)

### Solution Rapide

```bash
# Trouver et tuer le processus
lsof -ti:3000 | xargs kill -9

# Ou trouver manuellement
lsof -i:3000

# Puis tuer avec le PID affiché
kill -9 <PID>
```

### Alternative: Changer le Port

Éditer `backend/.env`:
```env
PORT=3001
```

Puis mettre à jour `frontend/src/app/services/*.service.ts` pour pointer vers le nouveau port.

## PostgreSQL Non Accessible

### Vérifier que PostgreSQL Tourne

```bash
# macOS avec Homebrew
brew services list | grep postgresql

# Démarrer si nécessaire
brew services start postgresql@14

# Vérifier connexion
pg_isready
```

### Erreur: "role postgres does not exist"

Avec Homebrew, l'utilisateur par défaut est votre nom d'utilisateur, pas "postgres".

Éditer `backend/.env`:
```env
DB_USER=votre_nom_utilisateur  # Pas "postgres"
DB_PASSWORD=  # Laisser vide si pas de mot de passe
```

## Erreur de Migration Knex

### "Invalid migration: run.js must have both an up and down function"

Le fichier `migrations/run.js` n'est pas une vraie migration. Le déplacer:

```bash
cd backend
mv migrations/run.js migrations/run.js.bak
npm run migrate
```

## Erreur Seed: "relation does not exist"

Les migrations n'ont pas été exécutées. Exécuter:

```bash
npm run migrate
npm run seed
```

## Frontend Angular - Erreurs de Modules

### "Cannot find module '@angular/core'"

```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
```

## Binance Client Non Initialisé

Vérifier que `.env` contient:
```env
BINANCE_API_KEY=votre_cle
BINANCE_API_SECRET=votre_secret
BINANCE_TESTNET=true
```

## Base de Données Existe Déjà

Si vous voulez réinitialiser:

```bash
# Supprimer et recréer
dropdb agent_trading
createdb agent_trading

# Puis migrations
npm run migrate
npm run seed
```

## Commandes Utiles

```bash
# Vérifier processus Node
ps aux | grep node

# Tuer tous les processus Node (attention!)
pkill -9 node

# Vérifier ports utilisés
lsof -i:3000
lsof -i:4200

# Logs backend
tail -f backend/logs/combined.log

# Vérifier connexion DB
psql -U votre_user -d agent_trading -c "SELECT 1;"
```




