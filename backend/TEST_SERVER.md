# 🧪 Guide de Test du Serveur

Guide pour tester le serveur backend et ses fonctionnalités.

## 🚀 Démarrage du Serveur

### 1. Installer les dépendances

```bash
cd backend
npm install
```

### 2. Créer le fichier .env

```bash
# Copier le template
cp .env.example .env

# Ou créer manuellement avec le contenu minimum:
```

```env
PORT=5000
NODE_ENV=development
JWT_SECRET=mon_secret_jwt_super_securise_changez_moi
CORS_ORIGIN=http://localhost:3000
LOG_COLORS=true
```

### 3. Lancer le serveur

```bash
# Mode développement (avec nodemon - rechargement auto)
npm run dev

# Mode production
npm start
```

Vous devriez voir :

```
============================================================
🏥  SERVEUR API MEDICAL DÉMARRÉ
============================================================
✓ Environnement: development
✓ Port: 5000
✓ URL: http://localhost:5000
✓ Health Check: http://localhost:5000/api/health
✓ CORS Origin: http://localhost:3000
============================================================
📝 Serveur prêt à recevoir des requêtes...
```

---

## 🔍 Tests des Endpoints

### Test 1: Health Check

**Requête:**
```bash
curl http://localhost:5000/api/health
```

**Réponse attendue:**
```json
{
  "status": "ok",
  "message": "Server is running",
  "timestamp": 1705058400000,
  "environment": "development",
  "uptime": 123.456,
  "version": "1.0.0"
}
```

**Avec Postman/Insomnia:**
- Method: `GET`
- URL: `http://localhost:5000/api/health`

---

### Test 2: Route Racine de l'API

**Requête:**
```bash
curl http://localhost:5000/api
```

**Réponse attendue:**
```json
{
  "success": true,
  "message": "Bienvenue sur l'API de Gestion de Rendez-vous Médicaux",
  "version": "1.0.0",
  "endpoints": {
    "health": "/api/health",
    "auth": "/api/auth",
    "appointments": "/api/appointments",
    "users": "/api/users",
    "statistics": "/api/statistics"
  },
  "documentation": "Consultez le README.md pour plus d'informations"
}
```

---

### Test 3: Route 404 (Non Trouvée)

**Requête:**
```bash
curl http://localhost:5000/api/route-inexistante
```

**Réponse attendue:**
```json
{
  "success": false,
  "message": "Route non trouvée: GET /api/route-inexistante",
  "timestamp": "2026-01-12T10:30:00.000Z",
  "path": "/api/route-inexistante",
  "method": "GET"
}
```

**Status:** `404 Not Found`

---

## 🧪 Tests des Middlewares

### Test du Logger

Faites quelques requêtes et observez la console :

```bash
curl http://localhost:5000/api/health
curl http://localhost:5000/api
curl http://localhost:5000/api/test
```

**Console (attendu):**
```
[10:30:45] GET     200 /api/health 12ms 127.0.0.1
[10:30:46] GET     200 /api 8ms 127.0.0.1
[10:30:47] GET     404 /api/test 5ms 127.0.0.1
```

Les couleurs :
- 🟢 **Vert** : GET, 2xx (succès)
- 🟡 **Jaune** : POST, 4xx (erreur client)
- 🔵 **Bleu** : PUT
- 🔴 **Rouge** : DELETE, 5xx (erreur serveur)

---

### Test du Gestionnaire d'Erreurs

Créez un fichier de test temporaire `test-error.js` :

```javascript
// backend/test-error.js
const express = require('express');
const app = express();
const { errorHandler, AppError } = require('./src/middleware/errorHandler');

app.get('/test-error', (req, res, next) => {
  throw new AppError('Ceci est une erreur de test', 400);
});

app.use(errorHandler);

app.listen(5001, () => {
  console.log('Test serveur sur http://localhost:5001');
});
```

Lancer et tester :

```bash
node backend/test-error.js

# Dans un autre terminal:
curl http://localhost:5001/test-error
```

---

## 📝 Tests avec Fichiers de Log

Activez les logs fichier :

```env
# Dans .env
LOG_TO_FILE=true
```

Redémarrez le serveur et faites des requêtes :

```bash
curl http://localhost:5000/api/health
curl http://localhost:5000/api
```

Vérifiez les fichiers créés :

```bash
ls backend/logs/
# Devrait afficher: app.log
```

Contenu de `app.log` :

```
12/01/2026, 10:30:45 | GET     | 200 | /api/health | 12ms | 127.0.0.1 | curl/7.68.0
12/01/2026, 10:30:46 | GET     | 200 | /api | 8ms | 127.0.0.1 | curl/7.68.0
```

---

## 🧪 Test de Validation XSD

Créez un script de test `test-xsd.js` :

```javascript
// backend/test-xsd.js
const fs = require('fs');
const libxmljs = require('libxmljs2');

// Lire le fichier XSD
const xsdPath = './src/data/xsd/users.xsd';
const xmlPath = './src/data/xml/users.xml';

const xsdContent = fs.readFileSync(xsdPath, 'utf8');
const xmlContent = fs.readFileSync(xmlPath, 'utf8');

// Parser
const xsdDoc = libxmljs.parseXml(xsdContent);
const xmlDoc = libxmljs.parseXml(xmlContent);

// Valider
const isValid = xmlDoc.validate(xsdDoc);

if (isValid) {
  console.log('✅ XML valide selon le schéma XSD');
} else {
  console.log('❌ XML invalide');
  console.log(xmlDoc.validationErrors);
}
```

Lancer :

```bash
node backend/test-xsd.js
```

---

## 🔧 Variables d'Environnement pour Tests

### Configuration Minimale

```env
PORT=5000
NODE_ENV=development
JWT_SECRET=test_secret_key
```

### Configuration Complète de Test

```env
# Serveur
PORT=5000
NODE_ENV=development

# Sécurité
JWT_SECRET=test_jwt_secret_key_for_development_only
JWT_EXPIRES_IN=1h
BCRYPT_ROUNDS=10

# CORS
CORS_ORIGIN=http://localhost:3000
CORS_CREDENTIALS=true

# Données XML
XML_DATA_PATH=./src/data/xml
XSD_SCHEMA_PATH=./src/data/xsd
XSLT_TRANSFORM_PATH=./src/data/xslt

# Logs
LOG_LEVEL=debug
LOG_COLORS=true
LOG_TO_FILE=true
SHOW_ERROR_STACK=true

# Limites
BODY_LIMIT=10mb
REQUEST_TIMEOUT=30000
```

---

## 📊 Résultats Attendus

### ✅ Serveur Démarre Correctement

- [x] Message de démarrage coloré dans la console
- [x] Serveur écoute sur le port 5000
- [x] Aucune erreur au démarrage

### ✅ Health Check Fonctionne

- [x] GET `/api/health` retourne 200
- [x] Réponse JSON avec status "ok"
- [x] Timestamp présent

### ✅ Logging Fonctionne

- [x] Logs colorés dans la console
- [x] Format: `[HH:MM:SS] METHOD STATUS /path duration IP`
- [x] Couleurs appropriées selon méthode et status

### ✅ Gestion d'Erreurs Fonctionne

- [x] Routes 404 retournent erreur formatée
- [x] Erreurs capturées et formatées en JSON
- [x] Stack trace en mode développement

### ✅ XSD/XML Fonctionne

- [x] Fichier XSD valide
- [x] Fichier XML valide selon XSD
- [x] Utilisateurs exemples présents

---

## 🐛 Dépannage

### Erreur: Port déjà utilisé

```bash
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Mac/Linux
lsof -ti:5000 | xargs kill -9
```

### Erreur: Module non trouvé

```bash
# Réinstaller les dépendances
rm -rf node_modules package-lock.json
npm install
```

### Erreur: Cannot find module './src/middleware/...'

Vérifiez que vous êtes dans le dossier `backend/` :

```bash
pwd  # Devrait afficher: .../medical/backend
```

### Logs fichiers non créés

```bash
# Créer le dossier manuellement
mkdir logs

# Vérifier les permissions
ls -la logs/
```

---

## 📚 Prochaines Étapes

Maintenant que le serveur de base fonctionne :

1. ✅ Serveur Express configuré
2. ✅ Middlewares (logger, errorHandler, validation) opérationnels
3. ✅ Schéma XSD utilisateurs créé
4. ⏳ Créer les services (xmlService, authService)
5. ⏳ Créer les contrôleurs (authController, userController)
6. ⏳ Créer les routes (auth, users, appointments)
7. ⏳ Implémenter le pattern Observer
8. ⏳ Ajouter l'authentification JWT

---

**Bon développement ! 🚀**
