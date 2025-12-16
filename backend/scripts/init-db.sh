#!/bin/bash

# Script d'initialisation de la base de données
# Usage: ./scripts/init-db.sh

set -e

echo "🚀 Initialisation de la base de données Agent Trading..."

# Vérifier que PostgreSQL est disponible
if ! command -v psql &> /dev/null; then
    echo "❌ PostgreSQL n'est pas installé ou pas dans le PATH"
    exit 1
fi

# Charger les variables d'environnement
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
else
    echo "⚠️  Fichier .env non trouvé. Utilisation des valeurs par défaut."
    export DB_HOST=${DB_HOST:-localhost}
    export DB_PORT=${DB_PORT:-5432}
    export DB_NAME=${DB_NAME:-agent_trading}
    export DB_USER=${DB_USER:-postgres}
fi

echo "📊 Configuration:"
echo "   Host: $DB_HOST"
echo "   Port: $DB_PORT"
echo "   Database: $DB_NAME"
echo "   User: $DB_USER"

# Créer la base de données si elle n'existe pas
echo ""
echo "📦 Création de la base de données (si elle n'existe pas)..."
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -tc "SELECT 1 FROM pg_database WHERE datname = '$DB_NAME'" | grep -q 1 || \
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -c "CREATE DATABASE $DB_NAME"

if [ $? -eq 0 ]; then
    echo "✅ Base de données créée ou déjà existante"
else
    echo "❌ Erreur lors de la création de la base de données"
    exit 1
fi

# Exécuter les migrations
echo ""
echo "🔄 Exécution des migrations..."
npm run migrate

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Base de données initialisée avec succès!"
    echo ""
    echo "📝 Prochaines étapes:"
    echo "   1. Créer un agent: curl -X POST http://localhost:3000/api/agents -H 'Content-Type: application/json' -d '{\"name\": \"Mon Bot\"}'"
    echo "   2. Créer un user dans la base de données"
    echo "   3. Créer une délégation pour l'agent"
    echo ""
else
    echo "❌ Erreur lors de l'exécution des migrations"
    exit 1
fi




