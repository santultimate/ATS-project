# Guide de Déploiement - Agent Trading System

## 🐳 Déploiement avec Docker (Recommandé)

### Prérequis

- Docker et Docker Compose installés
- Clés Binance Testnet (ou Production)

### Étapes de Déploiement

#### 1. Configuration

```bash
cd backend
cp env.template .env
# Éditer .env avec vos credentials
```

**Variables importantes dans `.env`:**
```env
BINANCE_API_KEY=your_testnet_api_key
BINANCE_API_SECRET=your_testnet_api_secret
BINANCE_TESTNET=true
AGENT_KEY_SIGNING_SALT=change_this_long_secret
```

#### 2. Démarrage avec Docker Compose

```bash
# Depuis la racine du projet
docker-compose up --build
```

Cela démarre:
- **PostgreSQL** sur le port 5432
- **Backend** sur le port 3000
- **pgAdmin** sur le port 8080 (admin@local / admin)

#### 3. Migrations et Seeds

Dans un nouveau terminal:

```bash
# Entrer dans le container backend
docker-compose exec backend sh

# Exécuter les migrations
npm run migrate

# Exécuter les seeds
npm run seed

# Générer la clé agent
npm run create-agent

# Sauvegarder la clé affichée!
exit
```

#### 4. Vérification

```bash
# Health check
curl http://localhost:3000/health

# Devrait retourner: {"status":"ok",...}
```

## 📦 Déploiement Local (Sans Docker)

### Prérequis

- Node.js 18+
- PostgreSQL 14+

### Étapes

```bash
# 1. Backend
cd backend
npm install
cp env.template .env
# Éditer .env

# 2. Base de données
createdb agent_trading

# 3. Migrations
npm run migrate
npm run seed
npm run create-agent

# 4. Démarrer
npm run dev
```

## 🚀 Déploiement Production

### Checklist Sécurité

- [ ] Utiliser HTTPS
- [ ] Changer tous les secrets par défaut
- [ ] Configurer IP whitelist sur Binance
- [ ] Désactiver withdraw sur la clé API
- [ ] Utiliser un sous-compte Binance
- [ ] Configurer monitoring et alertes
- [ ] Mettre en place backups de la DB
- [ ] Configurer authentification JWT pour users
- [ ] Activer rate limiting
- [ ] Configurer logs rotation

### Variables d'Environnement Production

```env
NODE_ENV=production
BINANCE_TESTNET=false
DB_SSL=true
AGENT_KEY_SIGNING_SALT=<long_random_secret>
JWT_SECRET=<long_random_secret>
```

### Docker Production

```bash
# Build
docker-compose -f docker-compose.prod.yml build

# Start
docker-compose -f docker-compose.prod.yml up -d
```

## 📊 Monitoring

### Logs

```bash
# Logs backend
docker-compose logs -f backend

# Logs database
docker-compose logs -f db
```

### pgAdmin

Accéder à http://localhost:8080:
- Email: admin@local
- Password: admin

## 🔄 Mises à Jour

```bash
# Pull latest code
git pull

# Rebuild et restart
docker-compose up --build -d

# Migrations si nécessaire
docker-compose exec backend npm run migrate
```

## 🛠️ Dépannage

### Base de données ne démarre pas

```bash
# Vérifier les logs
docker-compose logs db

# Redémarrer
docker-compose restart db
```

### Backend ne peut pas se connecter à la DB

Vérifier que `DB_HOST=db` dans docker-compose.yml

### Migrations échouent

```bash
# Rollback
docker-compose exec backend npm run migrate:rollback

# Réessayer
docker-compose exec backend npm run migrate
```




