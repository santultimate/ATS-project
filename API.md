# Documentation API - Agent Trading System

## Base URL

```
http://localhost:3000/api
```

## Authentification

Les endpoints nécessitant une authentification agent utilisent le header :
```
x-agent-key: votre_api_key_agent
```

## Endpoints

### Agents

#### Créer un Agent
```http
POST /api/agents
Content-Type: application/json

{
  "name": "Mon Bot Trading"
}
```

**Réponse:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Mon Bot Trading",
    "api_key": "ak_xxxxxxxxxxxxx",
    "active": true,
    "created_at": "2024-01-01T00:00:00.000Z"
  },
  "message": "Agent created successfully. Save the API key - it will not be shown again."
}
```

⚠️ **IMPORTANT**: Sauvegardez l'`api_key` - il ne sera plus affiché!

#### Lister les Agents
```http
GET /api/agents
```

#### Obtenir un Agent
```http
GET /api/agents/:id
```

#### Activer/Désactiver un Agent
```http
PATCH /api/agents/:id/status
Content-Type: application/json

{
  "active": true
}
```

### Délégations

#### Créer une Délégation
```http
POST /api/delegations
Content-Type: application/json

{
  "user_id": 1,
  "agent_id": 1,
  "scope": "spot:trade",
  "max_order_amount": 1000,
  "daily_limit": 10000,
  "instruments_allowed": ["BTCUSDT", "ETHUSDT"],
  "auto_execute": false,
  "require_approval_threshold": 0.5,
  "valid_to": null
}
```

**Paramètres:**
- `user_id` (requis): ID de l'utilisateur
- `agent_id` (requis): ID de l'agent
- `scope` (optionnel): Portée de la délégation (défaut: "spot:trade")
- `max_order_amount` (optionnel): Montant maximum par ordre (défaut: 1000)
- `daily_limit` (optionnel): Limite quotidienne (défaut: 10000)
- `instruments_allowed` (optionnel): Liste des symboles autorisés (défaut: [])
- `auto_execute` (optionnel): Exécution automatique (défaut: false)
- `require_approval_threshold` (optionnel): Seuil d'approbation (0-1, défaut: 0.5)
- `valid_to` (optionnel): Date d'expiration (défaut: null)

#### Obtenir les Délégations d'un User
```http
GET /api/delegations?userId=1
```

#### Obtenir une Délégation
```http
GET /api/delegations/:id
```

#### Approuver une Délégation
```http
PATCH /api/delegations/:id/approve
Content-Type: application/json

{
  "approved": true
}
```

#### Révoquer une Délégation
```http
DELETE /api/delegations/:id
```

### Ordres (Agent)

#### Placer un Ordre
```http
POST /api/agents/:agentId/trade
Content-Type: application/json
x-agent-key: votre_api_key_agent

{
  "userId": 1,
  "symbol": "BTCUSDT",
  "side": "BUY",
  "type": "MARKET",
  "quantity": 0.001,
  "price": 50000  // Requis pour LIMIT orders
}
```

**Réponse (succès):**
```json
{
  "success": true,
  "data": {
    "request_id": "uuid",
    "order_result": {
      "orderId": 12345,
      "symbol": "BTCUSDT",
      "side": "BUY",
      "type": "MARKET",
      "status": "FILLED"
    },
    "estimated_cost": 50.00
  }
}
```

**Réponse (approbation requise):**
```json
{
  "success": true,
  "message": "Approval required",
  "data": {
    "audit_id": 1,
    "request_id": "uuid",
    "estimated_cost": 5000.00,
    "requires_approval": true
  }
}
```

### IA - Propositions

#### Obtenir une Proposition IA
```http
POST /api/ai/propose
Content-Type: application/json

{
  "userId": 1,
  "agentId": 1,
  "symbol": "BTCUSDT",
  "options": {
    "timeframe": "1h",
    "shortPeriod": 50,
    "longPeriod": 200,
    "minConfidence": 0.6
  }
}
```

**Réponse:**
```json
{
  "success": true,
  "data": {
    "action": "BUY",
    "symbol": "BTCUSDT",
    "reason": "ma_cross_up_rsi_ok",
    "confidence": 0.85,
    "currentPrice": 50000,
    "shortMA": 50100,
    "longMA": 49900,
    "rsi": 55,
    "suggestedQty": "0.002",
    "suggestedAmount": 100,
    "availableBalance": 1000,
    "timeframe": "1h",
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
}
```

#### Obtenir des Propositions Multiples
```http
POST /api/ai/propose-multiple
Content-Type: application/json

{
  "userId": 1,
  "agentId": 1,
  "symbols": ["BTCUSDT", "ETHUSDT", "BNBUSDT"],
  "options": {}
}
```

### Audit

#### Obtenir les Logs d'Audit
```http
GET /api/audit?userId=1&limit=100&offset=0&status=placed
```

**Paramètres:**
- `userId` (requis): ID de l'utilisateur
- `limit` (optionnel): Nombre de résultats (défaut: 100)
- `offset` (optionnel): Offset (défaut: 0)
- `status` (optionnel): Filtrer par statut

#### Obtenir les Approbations en Attente
```http
GET /api/audit/pending-approvals?userId=1
```

#### Approuver un Ordre
```http
POST /api/audit/:id/approve
Content-Type: application/json

{
  "approved": true,
  "userId": 1
}
```

#### Obtenir un Audit par ID
```http
GET /api/audit/:id
```

### Balance

#### Obtenir Tous les Soldes
```http
GET /api/balance
```

**Réponse:**
```json
{
  "success": true,
  "data": {
    "balances": [
      {
        "asset": "USDT",
        "free": 1000.00,
        "locked": 0.00,
        "total": 1000.00
      }
    ],
    "total_assets": 1
  }
}
```

#### Obtenir le Solde d'un Asset
```http
GET /api/balance/USDT
```

### Notifications

#### Obtenir les Notifications
```http
GET /api/notifications?userId=1&limit=50&offset=0&unreadOnly=false
```

#### Marquer comme Lu
```http
PATCH /api/notifications/:id/read?userId=1
```

#### Marquer Toutes comme Lues
```http
PATCH /api/notifications/read-all?userId=1
```

#### Supprimer une Notification
```http
DELETE /api/notifications/:id?userId=1
```

## Codes de Statut

- `200` - Succès
- `201` - Créé
- `202` - Accepté (approbation requise)
- `400` - Requête invalide
- `401` - Non authentifié
- `403` - Interdit (pas de délégation, etc.)
- `404` - Non trouvé
- `409` - Conflit (délégation existante, etc.)
- `500` - Erreur serveur
- `503` - Service indisponible (Binance non initialisé)

## Statuts d'Ordre

- `pending` - En attente
- `pending_approval` - En attente d'approbation
- `approved` - Approuvé (en cours d'exécution)
- `placed` - Ordre placé avec succès
- `rejected` - Rejeté
- `failed` - Échec
- `cancelled` - Annulé

## Gestion des Erreurs

Toutes les erreurs suivent ce format:

```json
{
  "success": false,
  "message": "Description de l'erreur",
  "error": "Détails techniques (optionnel)"
}
```

## Rate Limiting

- API générale: 100 requêtes / 15 minutes
- Endpoints agents: 60 requêtes / minute

## Exemples d'Utilisation

### Flux Complet: Créer Agent → Délégation → Trader

```bash
# 1. Créer un agent
AGENT_RESPONSE=$(curl -s -X POST http://localhost:3000/api/agents \
  -H "Content-Type: application/json" \
  -d '{"name": "Mon Bot"}')

AGENT_ID=$(echo $AGENT_RESPONSE | jq -r '.data.id')
AGENT_KEY=$(echo $AGENT_RESPONSE | jq -r '.data.api_key')

echo "Agent créé: ID=$AGENT_ID, Key=$AGENT_KEY"

# 2. Créer une délégation
curl -X POST http://localhost:3000/api/delegations \
  -H "Content-Type: application/json" \
  -d "{
    \"user_id\": 1,
    \"agent_id\": $AGENT_ID,
    \"max_order_amount\": 100,
    \"daily_limit\": 1000,
    \"instruments_allowed\": [\"BTCUSDT\"]
  }"

# 3. Approuver la délégation
curl -X PATCH http://localhost:3000/api/delegations/1/approve \
  -H "Content-Type: application/json" \
  -d '{"approved": true}'

# 4. Obtenir une proposition IA
curl -X POST http://localhost:3000/api/ai/propose \
  -H "Content-Type: application/json" \
  -d "{
    \"userId\": 1,
    \"agentId\": $AGENT_ID,
    \"symbol\": \"BTCUSDT\"
  }"

# 5. Placer un ordre
curl -X POST http://localhost:3000/api/agents/$AGENT_ID/trade \
  -H "Content-Type: application/json" \
  -H "x-agent-key: $AGENT_KEY" \
  -d '{
    "userId": 1,
    "symbol": "BTCUSDT",
    "side": "BUY",
    "type": "MARKET",
    "quantity": 0.001
  }'
```




