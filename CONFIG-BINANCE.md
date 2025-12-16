# 🔑 Configuration Binance Testnet

## ⚠️ Erreur Actuelle

L'erreur "API-key format invalid" indique que les clés Binance ne sont pas configurées ou sont invalides.

## 📝 Solution

### 1. Obtenir les Clés Binance Testnet

1. Aller sur **https://testnet.binance.vision/**
2. Créer un compte testnet (gratuit)
3. Se connecter
4. Aller dans **"API Management"** ou **"API Keys"**
5. Cliquer sur **"Create API Key"**
6. **Permissions IMPORTANTES**:
   - ✅ **Spot Trading** (activé)
   - ❌ **Withdraw** (DÉSACTIVÉ - OBLIGATOIRE!)
   - ❌ **Futures** (désactivé sauf si nécessaire)
7. Copier l'**API Key** et le **Secret**

### 2. Configurer dans .env

Éditer `backend/.env`:

```env
BINANCE_TESTNET=true
BINANCE_API_KEY=votre_cle_api_testnet_ici
BINANCE_API_SECRET=votre_secret_testnet_ici
```

**Exemple:**
```env
BINANCE_TESTNET=true
BINANCE_API_KEY=test_abc123xyz789
BINANCE_API_SECRET=test_secret_xyz789abc123
```

### 3. Redémarrer le Backend

```bash
cd backend
# Arrêter (Ctrl+C)
# Puis redémarrer
npm run dev
```

### 4. Vérifier

```bash
curl http://localhost:3000/api/balance
```

Devrait retourner les balances (ou un message d'erreur plus clair si toujours invalide).

## 🔍 Vérification

### Test de Connexion Binance

```bash
curl -X POST http://localhost:3000/api/ai/propose \
  -H "Content-Type: application/json" \
  -H "x-agent-key: 300c817c205f288c39cefe1ece1514ccc0eed7cbbdf684655cdf59ef4ff872f7" \
  -d '{"userId": 3, "agentId": 3, "symbol": "BTCUSDT"}'
```

Si ça fonctionne, les clés sont bonnes!

## ⚠️ Format des Clés

Les clés Binance Testnet ont généralement ce format:
- **API Key**: Commence souvent par `test_` ou une longue chaîne alphanumérique
- **Secret**: Longue chaîne alphanumérique

**Exemples valides:**
- API Key: `test_abc123def456...`
- Secret: `xyz789uvw012...`

## 🆘 Si les Clés Ne Fonctionnent Pas

1. Vérifier qu'elles sont bien copiées (pas d'espaces)
2. Vérifier que `BINANCE_TESTNET=true` dans .env
3. Vérifier les permissions sur Binance (Spot Trading activé)
4. Attendre quelques minutes après création (propagation)
5. Vérifier que vous utilisez bien le testnet (pas production)

## 📚 Ressources

- Binance Testnet: https://testnet.binance.vision/
- Documentation API: https://testnet.binance.vision/api-docs

---

Une fois configuré, le dashboard affichera les balances et vous pourrez trader!

