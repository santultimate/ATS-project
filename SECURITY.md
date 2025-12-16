# Guide de Sécurité - Agent Trading System

## ⚠️ AVERTISSEMENT IMPORTANT

Ce système permet à des agents IA d'exécuter des ordres de trading réels avec vos fonds. **La sécurité est CRITIQUE**.

## Checklist de Sécurité Obligatoire

### Avant le Déploiement

- [ ] **Testnet uniquement** pour les tests initiaux
- [ ] **Sous-compte Binance** séparé de votre compte principal
- [ ] **API Key avec Spot Trading uniquement** - Withdraw DÉSACTIVÉ
- [ ] **IP Whitelist** configurée sur Binance
- [ ] **Limites strictes** configurées (max_order_amount, daily_limit)
- [ ] **Instruments restreints** (seulement les paires autorisées)
- [ ] **Secrets changés** (JWT_SECRET, etc.)
- [ ] **HTTPS en production**
- [ ] **Backups de la base de données** configurés
- [ ] **Monitoring et alertes** en place

### Configuration Binance

#### 1. Créer un Sous-compte ou Utiliser Testnet

**Option A: Testnet (Recommandé pour tests)**
- Aller sur https://testnet.binance.vision/
- Créer un compte testnet
- Utiliser les fonds virtuels pour tester

**Option B: Sous-compte Binance**
- Via Binance Dashboard → Sub-accounts
- Créer un sous-compte dédié à l'IA
- Transférer uniquement les fonds nécessaires

#### 2. Générer une API Key Sécurisée

1. Aller dans **API Management**
2. Créer une nouvelle clé API
3. **Permissions CRITIQUES**:
   - ✅ **Spot Trading** (activé)
   - ❌ **Withdraw** (DÉSACTIVÉ - OBLIGATOIRE!)
   - ❌ **Futures** (désactivé sauf si nécessaire)
   - ❌ **Margin** (désactivé sauf si nécessaire)

4. **IP Whitelist**:
   - Ajouter uniquement l'IP de votre serveur
   - Ne pas utiliser "0.0.0.0/0" (toutes les IP)

5. **Nom de la clé**: Utiliser un nom descriptif (ex: "Agent-Trading-Server-Prod")

#### 3. Stocker les Clés de Manière Sécurisée

```bash
# Dans .env (jamais commité!)
BINANCE_API_KEY=your_key_here
BINANCE_API_SECRET=your_secret_here

# Vérifier que .env est dans .gitignore
cat .gitignore | grep .env
```

### Configuration des Délégations

#### Limites Recommandées

```json
{
  "max_order_amount": 100,        // Montant max par ordre
  "daily_limit": 1000,             // Limite quotidienne
  "instruments_allowed": ["BTCUSDT", "ETHUSDT"],  // Seulement paires autorisées
  "auto_execute": false,           // Toujours false au début
  "require_approval_threshold": 0.3  // Approbation pour >30% de daily_limit
}
```

#### Progression Recommandée

1. **Phase 1 - Testnet**: 
   - `max_order_amount`: 10
   - `daily_limit`: 100
   - `auto_execute`: false
   - Tous les ordres nécessitent approbation

2. **Phase 2 - Testnet avec Auto-execution**:
   - `max_order_amount`: 50
   - `daily_limit`: 500
   - `auto_execute`: true
   - `require_approval_threshold`: 0.5

3. **Phase 3 - Production (petits montants)**:
   - `max_order_amount`: 100
   - `daily_limit`: 1000
   - `auto_execute`: true
   - `require_approval_threshold`: 0.3

4. **Phase 4 - Production (montants moyens)**:
   - Augmenter progressivement après validation

### Sécurité du Code

#### Variables d'Environnement

**Jamais** hardcoder les credentials:
```javascript
// ❌ MAUVAIS
const apiKey = "ma_cle_secrete";

// ✅ BON
const apiKey = process.env.BINANCE_API_KEY;
```

#### Validation des Entrées

Tous les ordres sont validés:
- Format du symbol
- Quantité positive
- Prix pour LIMIT orders
- Délégation active
- Limites respectées

#### Audit Immutable

Tous les ordres sont loggés dans `order_audit`:
- Payload complet
- Agent responsable
- User propriétaire
- Statut et résultat
- Timestamp

### Monitoring et Alertes

#### Logs à Surveiller

1. **Erreurs Binance** (`backend/logs/error.log`)
2. **Ordres rejetés** (table `order_audit` avec status='rejected')
3. **Limites dépassées** (notifications)
4. **Tentatives d'authentification échouées**

#### Alertes Recommandées

- Email/Push pour chaque ordre placé
- Email/Push pour ordres nécessitant approbation
- Email/Push pour erreurs critiques
- Email/Push pour limites quotidiennes atteintes (>80%)

### Sécurité Réseau

#### Production

- ✅ HTTPS obligatoire
- ✅ CORS restreint au domaine frontend
- ✅ Rate limiting activé
- ✅ Helmet.js pour headers sécurisés
- ✅ IP whitelist sur Binance

#### Développement

- ⚠️ Utiliser uniquement testnet
- ⚠️ Ne pas exposer le serveur publiquement
- ⚠️ Utiliser ngrok/tunnels uniquement pour tests

### Gestion des Secrets

#### Rotation des Clés

- Roter les clés API tous les 90 jours
- Roter JWT_SECRET en production
- Ne jamais réutiliser les secrets

#### Stockage

- Utiliser un gestionnaire de secrets (AWS Secrets Manager, HashiCorp Vault)
- Ne jamais commit les secrets dans Git
- Utiliser des variables d'environnement
- Chiffrer les secrets en base de données si nécessaire

### Backup et Récupération

#### Base de Données

- Backup quotidien de PostgreSQL
- Conserver les backups 30 jours minimum
- Tester la restauration régulièrement

#### Logs d'Audit

- Les logs d'audit sont immuables
- Exporter régulièrement vers S3/Cloud Storage
- Conserver indéfiniment pour conformité

### Conformité Légale

#### Responsabilité

- Vous êtes responsable de tous les ordres exécutés
- Conserver les preuves d'autorisation (logs, UI consent)
- Mettre en place conditions d'utilisation

#### KYC/AML

- Vérifier les obligations selon votre pays
- Conserver les logs pour audit
- Respecter les limites de trading

### Réponse aux Incidents

#### En Cas de Comportement Anormal

1. **Révoquer immédiatement** la délégation
2. **Désactiver** l'agent
3. **Vérifier** les logs d'audit
4. **Contacter** Binance si nécessaire
5. **Analyser** les ordres suspects

#### Plan d'Action

```bash
# 1. Révoquer toutes les délégations
UPDATE delegations SET active = false;

# 2. Désactiver tous les agents
UPDATE agents SET active = false;

# 3. Vérifier les ordres récents
SELECT * FROM order_audit 
WHERE created_at > NOW() - INTERVAL '1 hour'
ORDER BY created_at DESC;
```

### Tests de Sécurité

#### Avant Production

- [ ] Test de rate limiting
- [ ] Test de validation des entrées
- [ ] Test de limites de délégation
- [ ] Test d'approbation d'ordres
- [ ] Test de réjection d'ordres invalides
- [ ] Test de récupération après erreur
- [ ] Audit de code de sécurité
- [ ] Test de pénétration (optionnel mais recommandé)

### Ressources

- [Binance API Security](https://www.binance.com/en/support/faq/360002502072)
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)

## Contact en Cas d'Incident

En cas de problème de sécurité:
1. Révoquer immédiatement les délégations
2. Désactiver les agents
3. Vérifier les logs
4. Contacter le support si nécessaire




