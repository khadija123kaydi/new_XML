# 📦 Guide d'installation et de démarrage

## Prérequis

- **Node.js**: Version 18.x ou supérieure
- **npm**: Version 8.x ou supérieure
- **Système d'exploitation**: Windows, macOS, ou Linux

## Installation

### 1. Cloner le projet

```bash
git clone <url-du-repo>
cd medical/backend
```

### 2. Installer les dépendances

```bash
npm install
```

**Note importante pour Windows**: Le package `libxmljs2` nécessite des outils de compilation C++. Si l'installation échoue:

#### Option 1: Installer les outils de build Windows
```powershell
npm install --global windows-build-tools
```

#### Option 2: Utiliser une alternative (recommandé)
Modifier `xmlValidator.js` pour utiliser uniquement `xml2js` au lieu de `libxmljs2` pour la validation XSD.

### 3. Configurer les variables d'environnement

Copier le fichier `.env.example` en `.env`:

```bash
cp .env.example .env
```

**PowerShell (Windows):**
```powershell
Copy-Item .env.example .env
```

Modifier `.env` selon vos besoins:

```env
PORT=5000
JWT_SECRET=your_super_secret_jwt_key_here_replace_it_with_a_strong_one
CORS_ORIGIN=http://localhost:3000
LOG_FILE_PATH=./logs/app.log
NODE_ENV=development
```

### 4. Vérifier la structure des fichiers

Assurez-vous que la structure suivante existe:

```
backend/
├── src/
│   ├── data/
│   │   ├── xml/
│   │   │   ├── users.xml
│   │   │   └── appointments.xml
│   │   └── xsd/
│   │       ├── users.xsd
│   │       └── appointments.xsd
│   ├── middleware/
│   │   ├── errorHandler.js
│   │   ├── logger.js
│   │   └── validateRequest.js
│   ├── routes/
│   │   └── appointments.js
│   └── utils/
│       ├── xmlParser.js
│       └── xmlValidator.js
├── logs/ (sera créé automatiquement)
├── server.js
├── package.json
└── .env
```

## Démarrage

### Mode développement (avec nodemon)

```bash
npm run dev
```

Le serveur redémarrera automatiquement à chaque modification de fichier.

### Mode production

```bash
npm start
```

### Vérifier que le serveur fonctionne

Ouvrir un navigateur et aller sur:
```
http://localhost:5000/api/health
```

Vous devriez voir:
```json
{
  "status": "ok",
  "message": "Server is running",
  "timestamp": 1736697600000,
  "environment": "development",
  "uptime": 5.123,
  "version": "1.0.0"
}
```

## Tester les routes

### Option 1: Script de test automatique

```bash
node test-routes.js
```

Ce script teste automatiquement toutes les routes CRUD.

### Option 2: Utiliser cURL

**Lister tous les rendez-vous:**
```bash
curl http://localhost:5000/api/appointments
```

**Créer un rendez-vous:**
```bash
curl -X POST http://localhost:5000/api/appointments \
  -H "Content-Type: application/json" \
  -d "{\"patientId\":\"patient-ahmed-ouahlim\",\"medecinId\":\"medecin-rachid-alami\",\"secretaireId\":\"secretaire-fatima-chaoui\",\"dateHeure\":\"2026-01-25T14:30:00\",\"duree\":45,\"motif\":\"Consultation test\"}"
```

**PowerShell:**
```powershell
Invoke-RestMethod -Uri "http://localhost:5000/api/appointments" -Method GET
```

### Option 3: Utiliser Postman ou Thunder Client

Importer la collection depuis `src/routes/README.md`.

## Logs

Les logs sont affichés dans la console avec des couleurs:
- 🟢 Vert: Succès
- 🔴 Rouge: Erreurs
- 🟡 Jaune: Avertissements
- 🔵 Bleu: Informations

Les logs sont aussi sauvegardés dans:
```
backend/logs/app.log
```

## Problèmes courants

### Erreur: Cannot find module 'libxmljs2'

**Solution temporaire**: Commenter les imports et fonctions utilisant `libxmljs2` dans `xmlValidator.js`:

```javascript
// const libxmljs = require('libxmljs2');

export const validateXMLSchema = (xmlPath, xsdPath) => {
  // Validation XSD désactivée temporairement
  return { valid: true, errors: [] };
};
```

### Erreur: Port 5000 already in use

Changer le port dans `.env`:
```env
PORT=5001
```

### Erreur: ENOENT: no such file or directory

Vérifier que les fichiers XML existent dans `src/data/xml/`.

### Erreur: Permission denied lors de l'écriture

Vérifier les permissions du dossier:
```bash
chmod -R 755 backend/
```

## Commandes utiles

```bash
# Installer les dépendances
npm install

# Démarrer en mode dev
npm run dev

# Démarrer en mode production
npm start

# Tester les routes
node test-routes.js

# Vérifier les erreurs
npm audit

# Corriger les erreurs de sécurité
npm audit fix
```

## Endpoints disponibles

### API Health Check
- `GET /api/health` - Vérifier l'état du serveur

### Rendez-vous
- `GET /api/appointments` - Lister tous les rendez-vous
- `GET /api/appointments/:id` - Récupérer un rendez-vous
- `POST /api/appointments` - Créer un rendez-vous
- `PUT /api/appointments/:id` - Modifier un rendez-vous
- `DELETE /api/appointments/:id` - Supprimer un rendez-vous

Consultez `src/routes/README.md` pour la documentation complète.

## Prochaines étapes

1. Implémenter l'authentification JWT
2. Créer les routes pour les utilisateurs (`/api/users`)
3. Ajouter le pattern Observer pour les notifications
4. Implémenter l'autorisation basée sur les rôles (RBAC)
5. Ajouter les transformations XSLT pour les rapports PDF
6. Créer le frontend Next.js

## Support

Pour toute question ou problème:
1. Consultez la documentation dans `src/routes/README.md`
2. Vérifiez les logs dans la console et `logs/app.log`
3. Vérifiez que toutes les dépendances sont installées: `npm list`

---

**Version:** 1.0.0  
**Dernière mise à jour:** 2026-01-12
