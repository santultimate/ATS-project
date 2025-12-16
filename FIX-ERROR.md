# 🔧 Correction de l'Erreur "Internal server error"

## 🔍 Problème Identifié

L'erreur vient des **clés Binance non configurées**. Le fichier `.env` contient encore les valeurs par défaut:
```
BINANCE_API_KEY=your_binance_api_key_here
BINANCE_API_SECRET=your_binance_api_secret_here
```

## ✅ Solution Rapide

### Étape 1: Obtenir les Clés Binance Testnet

1. **Aller sur**: https://testnet.binance.vision/
2. **Créer un compte** (gratuit, pas besoin de KYC)
3. **Se connecter**
4. **Aller dans "API Management"** ou **"API Keys"**
5. **Créer une nouvelle clé API**
6. **Permissions**:
   - ✅ **Spot Trading** (activé)
   - ❌ **Withdraw** (DÉSACTIVÉ - OBLIGATOIRE!)
7. **Copier** l'API Key et le Secret

### Étape 2: Configurer dans .env

```bash
cd backend
nano .env  # ou votre éditeur préféré
```

**Remplacer:**
```env
BINANCE_API_KEY=your_binance_api_key_here
BINANCE_API_SECRET=your_binance_api_secret_here
```

**Par vos vraies clés:**
```env
BINANCE_API_KEY=votre_vraie_cle_testnet
BINANCE_API_SECRET=votre_vrai_secret_testnet
```

### Étape 3: Redémarrer le Backend

```bash
# Dans le terminal où tourne npm run dev
# Appuyer sur Ctrl+C pour arrêter
# Puis redémarrer
npm run dev
```

### Étape 4: Vérifier

1. **Rafraîchir le dashboard** (F5 ou bouton Refresh)
2. L'erreur devrait disparaître
3. Les balances devraient s'afficher

## 🧪 Test Rapide

```bash
curl http://localhost:3000/api/balance
```

Si les clés sont bonnes, vous verrez les balances. Sinon, un message d'erreur clair s'affichera.

## ⚠️ Important

- Utilisez **uniquement** Binance Testnet pour les tests
- Ne jamais utiliser votre compte principal
- Désactiver "Withdraw" sur la clé API
- Les clés testnet commencent souvent par `test_`

## 📝 Alternative Temporaire

Si vous voulez tester le système **sans Binance** pour l'instant:

1. Le dashboard fonctionnera pour:
   - ✅ Voir les délégations
   - ✅ Voir les logs d'audit
   - ✅ Voir les notifications
   - ✅ Obtenir des propositions IA (sans suggestedQty)

2. Ce qui ne fonctionnera pas:
   - ❌ Voir les balances
   - ❌ Placer des ordres réels
   - ❌ Vérifier les fonds disponibles

---

Une fois les clés configurées, tout fonctionnera parfaitement! 🚀

