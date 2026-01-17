# Middlewares Backend

Ce dossier contient tous les middlewares personnalisés pour l'API.

## 📁 Structure

```
middleware/
├── errorHandler.js      - Gestion globale des erreurs
├── logger.js            - Logging des requêtes HTTP
├── validateRequest.js   - Validation des données
└── README.md           - Ce fichier
```

## 🛠️ Middlewares Disponibles

### 1. errorHandler.js

Middleware de gestion des erreurs avec format JSON standardisé.

#### Utilisation

```javascript
// Dans server.js ou app.js
const { errorHandler, notFound, asyncHandler, AppError } = require('./middleware/errorHandler');

// Routes...

// 404 - Route non trouvée (avant errorHandler)
app.use(notFound);

// Gestion des erreurs globale (toujours en dernier)
app.use(errorHandler);
```

#### Wrapper asyncHandler

Pour les routes asynchrones, utilisez `asyncHandler` pour capturer automatiquement les erreurs :

```javascript
const { asyncHandler } = require('./middleware/errorHandler');

router.get('/users', asyncHandler(async (req, res) => {
  const users = await getUsersFromXML();
  res.json(users);
}));
```

#### Créer des erreurs personnalisées

```javascript
const { AppError } = require('./middleware/errorHandler');

// Dans un contrôleur
if (!user) {
  throw new AppError('Utilisateur non trouvé', 404);
}

// Avec des détails
throw new AppError('Validation échouée', 400, {
  field: 'email',
  message: 'Email déjà utilisé'
});
```

#### Réponse d'erreur

```json
{
  "success": false,
  "status": "error",
  "message": "Message d'erreur",
  "timestamp": "2026-01-12T10:30:00.000Z",
  "path": "/api/users",
  "method": "POST",
  "stack": "..." // Seulement en développement
}
```

---

### 2. logger.js

Middleware de logging des requêtes HTTP avec couleurs et sauvegarde fichier optionnelle.

#### Utilisation

```javascript
// Dans server.js
const logger = require('./middleware/logger');

// Console uniquement (défaut)
app.use(logger());

// Console + fichier
app.use(logger({ 
  console: true, 
  file: true,
  filename: 'app.log'
}));

// Sans couleurs
app.use(logger({ colors: false }));
```

#### Logger des erreurs

```javascript
const { logError, logEvent } = require('./middleware/logger');

// Logger une erreur
try {
  // Code...
} catch (error) {
  logError(error, req);
}

// Logger un événement
logEvent('Serveur démarré', 'info');
logEvent('Base de données connectée', 'success');
logEvent('Attention: Cache plein', 'warn');
```

#### Format Console

```
[10:30:45] GET     200 /api/users 45ms 127.0.0.1
[10:30:46] POST    201 /api/users 123ms 127.0.0.1
[10:30:47] DELETE  404 /api/users/999 12ms 127.0.0.1
```

#### Format Fichier (logs/app.log)

```
12/01/2026, 10:30:45 | GET     | 200 | /api/users | 45ms | 127.0.0.1 | Mozilla/5.0...
12/01/2026, 10:30:46 | POST    | 201 | /api/users | 123ms | 127.0.0.1 | PostmanRuntime...
```

---

### 3. validateRequest.js

Middleware de validation des données avec schémas personnalisés.

#### Utilisation de base

```javascript
const validateRequest = require('./middleware/validateRequest');

// Définir un schéma
const registerSchema = {
  nom: { type: 'string', required: true, minLength: 2, maxLength: 50 },
  prenom: { type: 'string', required: true, minLength: 2, maxLength: 50 },
  email: { type: 'email', required: true },
  password: { type: 'password', required: true },
  role: { 
    type: 'enum', 
    values: ['admin', 'medecin', 'secretaire', 'patient'], 
    required: true 
  },
  genre: { 
    type: 'enum', 
    values: ['homme', 'femme'], 
    required: true 
  }
};

// Utiliser dans une route
router.post('/register', validateRequest(registerSchema), userController.register);
```

#### Valider query ou params

```javascript
// Valider les query params
router.get('/users', validateRequest(searchSchema, 'query'), userController.search);

// Valider les params d'URL
router.get('/users/:id', validateRequest(idSchema, 'params'), userController.getById);
```

#### Types disponibles

| Type | Description | Règles |
|------|-------------|--------|
| `string` | Chaîne de caractères | `minLength`, `maxLength`, `pattern` |
| `number` | Nombre | `min`, `max` |
| `email` | Email valide | Format email |
| `password` | Mot de passe | Min 8 caractères + caractère spécial |
| `date` | Date valide | Format ISO |
| `phone` | Téléphone | Format français |
| `enum` | Valeur parmi une liste | `values: [...]` |
| `boolean` | Booléen | true/false |
| `array` | Tableau | - |
| `object` | Objet | - |

#### Exemples de schémas

```javascript
// Schéma pour login
const loginSchema = {
  email: { type: 'email', required: true },
  password: { type: 'string', required: true }
};

// Schéma pour rendez-vous
const appointmentSchema = {
  date: { type: 'date', required: true },
  heure: { 
    type: 'string', 
    required: true,
    pattern: /^([01]\d|2[0-3]):([0-5]\d)$/,
    patternMessage: 'Format heure invalide (HH:MM)'
  },
  patientId: { type: 'string', required: true },
  medecinId: { type: 'string', required: false }
};

// Schéma avec validation personnalisée
const updatePasswordSchema = {
  oldPassword: { type: 'string', required: true },
  newPassword: { type: 'password', required: true },
  confirmPassword: { 
    type: 'string', 
    required: true,
    custom: (value, data) => {
      if (value !== data.newPassword) {
        return 'Les mots de passe ne correspondent pas';
      }
      return true;
    }
  }
};
```

#### Schémas pré-définis

Le module exporte des schémas pré-définis :

```javascript
const { schemas } = require('./middleware/validateRequest');

// Utiliser un schéma pré-défini
router.post('/users', validateRequest(schemas.createUser), userController.create);
router.post('/login', validateRequest(schemas.login), authController.login);
router.post('/appointments', validateRequest(schemas.createAppointment), appointmentController.create);
```

#### Fonctions utilitaires

```javascript
const { 
  isValidEmail, 
  isValidPassword, 
  isValidDate,
  isValidPhone 
} = require('./middleware/validateRequest');

// Utiliser dans votre code
if (!isValidEmail(email)) {
  throw new Error('Email invalide');
}

if (!isValidPassword(password)) {
  throw new Error('Mot de passe trop faible');
}
```

#### Réponse d'erreur de validation

```json
{
  "success": false,
  "message": "Erreur de validation des données",
  "timestamp": "2026-01-12T10:30:00.000Z",
  "path": "/api/users",
  "method": "POST",
  "details": [
    {
      "field": "email",
      "message": "Le champ 'email' doit être une adresse email valide",
      "type": "email"
    },
    {
      "field": "password",
      "message": "Le champ 'password' doit contenir au moins 8 caractères et au moins un caractère spécial",
      "type": "password"
    }
  ]
}
```

---

## 📝 Exemple Complet

```javascript
// server.js
const express = require('express');
const logger = require('./middleware/logger');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const validateRequest = require('./middleware/validateRequest');

const app = express();

// Middlewares globaux
app.use(express.json());
app.use(logger({ console: true, file: true }));

// Routes
const userRoutes = require('./routes/users');
app.use('/api/users', userRoutes);

// 404
app.use(notFound);

// Gestion des erreurs (toujours en dernier)
app.use(errorHandler);

app.listen(5000);
```

```javascript
// routes/users.js
const express = require('express');
const router = express.Router();
const { asyncHandler } = require('../middleware/errorHandler');
const validateRequest = require('../middleware/validateRequest');
const userController = require('../controllers/userController');

// Schéma de validation
const createUserSchema = {
  nom: { type: 'string', required: true, minLength: 2 },
  email: { type: 'email', required: true },
  password: { type: 'password', required: true },
  role: { type: 'enum', values: ['patient', 'medecin'], required: true }
};

// Routes avec validation
router.post('/', 
  validateRequest(createUserSchema), 
  asyncHandler(userController.create)
);

router.get('/', asyncHandler(userController.getAll));

module.exports = router;
```

---

## 🔧 Variables d'Environnement

```env
# Logging
LOG_LEVEL=debug              # debug, verbose, info, warn, error
LOG_COLORS=true              # Activer les couleurs
LOG_TO_FILE=true             # Écrire dans des fichiers
LOG_ERRORS=true              # Logger les erreurs

# Environnement
NODE_ENV=development         # development ou production
SHOW_ERROR_STACK=true        # Afficher stack trace
```

---

## 📚 Bonnes Pratiques

1. **Toujours utiliser `asyncHandler`** pour les routes async
2. **Valider toutes les entrées** avec `validateRequest`
3. **Logger en production** avec fichiers pour debugging
4. **Ne jamais exposer** les stack traces en production
5. **Utiliser `AppError`** pour les erreurs métier

---

Créé pour le projet Medical Appointment System
