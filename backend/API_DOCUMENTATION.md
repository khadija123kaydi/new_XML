# 📚 Documentation complète de l'API

## Table des matières
1. [Authentification](#authentification)
2. [Routes Utilisateurs](#routes-utilisateurs)
3. [Routes Rendez-vous](#routes-rendez-vous)
4. [Middleware d'authentification](#middleware-dauthentification)

---

## Authentification

### Base URL
```
http://localhost:5000/api/auth
```

### 🔐 POST /api/auth/login
Authentifie un utilisateur et retourne un token JWT.

**Body (JSON):**
```json
{
  "email": "admin@medical.ma",
  "password": "Admin@123"
}
```

**Réponse réussie (200):**
```json
{
  "success": true,
  "message": "Connexion réussie",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "admin-mohammed-bennani",
    "nom": "Bennani",
    "prenom": "Mohammed",
    "email": "admin@medical.ma",
    "role": "admin",
    "genre": "homme",
    "telephone": "0612345678",
    "dateInscription": "2025-01-01T08:00:00Z",
    "actif": "true",
    "derniereConnexion": "2026-01-12T10:30:00Z"
  }
}
```

**Erreurs:**
- `400` - Email ou mot de passe manquant
- `401` - Email ou mot de passe incorrect
- `403` - Compte désactivé

---

### 🔐 POST /api/auth/logout
Déconnecte l'utilisateur (log l'action).

**Headers:**
```
Authorization: Bearer <token>
```

**Réponse réussie (200):**
```json
{
  "success": true,
  "message": "Déconnexion réussie"
}
```

---

### 🔐 GET /api/auth/me
Récupère le profil de l'utilisateur connecté.

**Headers:**
```
Authorization: Bearer <token>
```

**Réponse réussie (200):**
```json
{
  "success": true,
  "data": {
    "id": "admin-mohammed-bennani",
    "nom": "Bennani",
    "prenom": "Mohammed",
    "email": "admin@medical.ma",
    "role": "admin",
    "genre": "homme",
    "telephone": "0612345678",
    "dateInscription": "2025-01-01T08:00:00Z",
    "actif": "true",
    "derniereConnexion": "2026-01-12T10:30:00Z"
  }
}
```

**Erreurs:**
- `401` - Token manquant ou invalide
- `403` - Compte désactivé
- `404` - Utilisateur non trouvé

---

### 🔐 POST /api/auth/verify
Vérifie la validité d'un token.

**Headers:**
```
Authorization: Bearer <token>
```

**Réponse réussie (200):**
```json
{
  "success": true,
  "message": "Token valide",
  "user": {
    "id": "admin-mohammed-bennani",
    "email": "admin@medical.ma",
    "role": "admin",
    "nom": "Bennani",
    "prenom": "Mohammed"
  }
}
```

---

## Routes Utilisateurs

### Base URL
```
http://localhost:5000/api/users
```

### 👥 GET /api/users
Liste tous les utilisateurs (sans mots de passe).

**Query Parameters:**
- `role` (optionnel) - Filtrer par rôle: `admin`, `medecin`, `secretaire`, `patient`

**Exemples:**
```bash
GET /api/users
GET /api/users?role=medecin
```

**Réponse réussie (200):**
```json
{
  "success": true,
  "count": 6,
  "data": [
    {
      "id": "admin-mohammed-bennani",
      "nom": "Bennani",
      "prenom": "Mohammed",
      "email": "admin@medical.ma",
      "role": "admin",
      "genre": "homme",
      "telephone": "0612345678",
      "dateInscription": "2025-01-01T08:00:00Z",
      "actif": "true"
    }
  ],
  "filters": {
    "role": "medecin"
  }
}
```

---

### 👥 GET /api/users/:id
Récupère un utilisateur par ID (sans mot de passe).

**Exemple:**
```bash
GET /api/users/medecin-rachid-alami
```

**Réponse réussie (200):**
```json
{
  "success": true,
  "data": {
    "id": "medecin-rachid-alami",
    "nom": "Alami",
    "prenom": "Rachid",
    "email": "dr.alami@medical.ma",
    "role": "medecin",
    "genre": "homme",
    "specialite": "Dentiste",
    "telephone": "0623456789",
    "dateInscription": "2025-01-05T09:00:00Z",
    "actif": "true"
  }
}
```

**Erreurs:**
- `404` - Utilisateur non trouvé

---

### 👥 POST /api/users
Crée un nouvel utilisateur.

**Body (JSON):**
```json
{
  "nom": "Idrissi",
  "prenom": "Fatima",
  "email": "f.idrissi@medical.ma",
  "password": "Secure@123",
  "role": "secretaire",
  "genre": "femme",
  "telephone": "0634567890"
}
```

**Champs requis:**
- `nom`, `prenom`, `email`, `password`, `role`, `genre`

**Champs conditionnels:**
- `specialite` - Requis si `role` = "medecin"
- `adresse` - Requis si `role` = "patient"
- `dateNaissance` - Optionnel pour "patient"

**Réponse réussie (201):**
```json
{
  "success": true,
  "message": "Utilisateur créé avec succès",
  "data": {
    "id": "secretaire-fatima-idrissi-1736697600000",
    "nom": "Idrissi",
    "prenom": "Fatima",
    "email": "f.idrissi@medical.ma",
    "role": "secretaire",
    "genre": "femme",
    "telephone": "0634567890",
    "dateInscription": "2026-01-12T11:00:00Z",
    "actif": "true",
    "derniereConnexion": ""
  }
}
```

**Note:** Le mot de passe est automatiquement hashé avec bcrypt.

**Erreurs:**
- `400` - Données invalides ou email déjà utilisé

---

### 👥 PUT /api/users/:id
Modifie un utilisateur existant.

**Body (JSON):**
```json
{
  "telephone": "0645678901",
  "email": "nouveau.email@medical.ma"
}
```

**Note:**
- Le champ `role` ne peut pas être modifié (sécurité)
- Si un nouveau `password` est fourni, il sera automatiquement hashé
- Les champs `id` et `dateInscription` ne peuvent pas être modifiés

**Réponse réussie (200):**
```json
{
  "success": true,
  "message": "Utilisateur modifié avec succès",
  "data": {
    "id": "secretaire-fatima-idrissi-1736697600000",
    "nom": "Idrissi",
    "prenom": "Fatima",
    "email": "nouveau.email@medical.ma",
    "role": "secretaire",
    "genre": "femme",
    "telephone": "0645678901",
    "dateInscription": "2026-01-12T11:00:00Z",
    "actif": "true"
  }
}
```

**Erreurs:**
- `404` - Utilisateur non trouvé
- `400` - Données invalides

---

### 👥 DELETE /api/users/:id
Désactive un utilisateur (soft delete).

**Note:** Cette route ne supprime pas vraiment l'utilisateur, elle le désactive en mettant `actif: false`.

**Exemple:**
```bash
DELETE /api/users/secretaire-fatima-idrissi-1736697600000
```

**Réponse réussie (200):**
```json
{
  "success": true,
  "message": "Utilisateur désactivé avec succès",
  "data": {
    "id": "secretaire-fatima-idrissi-1736697600000",
    "nom": "Idrissi",
    "prenom": "Fatima",
    "email": "f.idrissi@medical.ma",
    "role": "secretaire",
    "actif": "false"
  }
}
```

**Erreurs:**
- `404` - Utilisateur non trouvé
- `403` - Impossible de se supprimer soi-même (à implémenter)

---

## Routes Rendez-vous

Voir `src/routes/README.md` pour la documentation complète des routes rendez-vous.

---

## Middleware d'authentification

### `authMiddleware`
Vérifie le token JWT dans le header `Authorization`.

**Usage:**
```javascript
const { authMiddleware } = require('./src/middleware/auth');

router.get('/protected', authMiddleware, (req, res) => {
  // req.user contient: { id, email, role, nom, prenom }
  res.json({ user: req.user });
});
```

**Header requis:**
```
Authorization: Bearer <token>
```

**Erreurs:**
- `401` - Token manquant, invalide ou expiré
- `500` - JWT_SECRET non configuré

---

### `authorize(allowedRoles)`
Vérifie que l'utilisateur a un rôle autorisé. Doit être utilisé APRÈS `authMiddleware`.

**Usage:**
```javascript
const { authMiddleware, authorize } = require('./src/middleware/auth');

// Seuls les admins et secrétaires peuvent accéder
router.post('/appointments', 
  authMiddleware, 
  authorize(['admin', 'secretaire']), 
  (req, res) => {
    // ...
  }
);
```

**Erreurs:**
- `403` - Rôle non autorisé

---

### `optionalAuth`
Authentification optionnelle. Si un token est fourni, il est vérifié, sinon la requête continue.

**Usage:**
```javascript
const { optionalAuth } = require('./src/middleware/auth');

router.get('/public-or-private', optionalAuth, (req, res) => {
  if (req.user) {
    // Utilisateur connecté
    res.json({ message: 'Connecté', user: req.user });
  } else {
    // Utilisateur non connecté
    res.json({ message: 'Public' });
  }
});
```

---

## Exemples complets

### Connexion et utilisation du token

```javascript
// 1. Se connecter
const loginResponse = await fetch('http://localhost:5000/api/auth/login', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    email: 'admin@medical.ma',
    password: 'Admin@123'
  })
});

const loginData = await loginResponse.json();
const token = loginData.token;

// 2. Utiliser le token pour accéder à une route protégée
const profileResponse = await fetch('http://localhost:5000/api/auth/me', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

const profileData = await profileResponse.json();
console.log(profileData.data);
```

### Créer un utilisateur

```javascript
const response = await fetch('http://localhost:5000/api/users', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    nom: 'Alaoui',
    prenom: 'Karim',
    email: 'k.alaoui@medical.ma',
    password: 'Secure@123',
    role: 'patient',
    genre: 'homme',
    adresse: '10 Rue des Fleurs, Casablanca',
    dateNaissance: '1990-05-15',
    telephone: '0656789012'
  })
});

const data = await response.json();
console.log(data);
```

---

## Comptes de test

### Admin
```
Email: admin@medical.ma
Password: Admin@2025!
```

### Médecin
```
Email: dr.alami@medical.ma
Password: Medecin@2025!
```

### Secrétaire
```
Email: fatima.chaoui@medical.ma
Password: Secretaire@2025!
```

### Patient
```
Email: ahmed.ouahlim@gmail.com
Password: Patient@2025!
```

---

## Sécurité

### Mots de passe
- Tous les mots de passe sont hashés avec bcrypt (10 rounds)
- Les mots de passe ne sont JAMAIS retournés dans les réponses API

### Tokens JWT
- Durée de vie: 24 heures
- Contenu: `{ id, email, role, nom, prenom }`
- Secret: Variable d'environnement `JWT_SECRET`

### Protection des routes
- Routes publiques: `/api/auth/login`
- Routes protégées: Toutes les autres (nécessitent un token)
- À implémenter: Autorisation par rôle sur toutes les routes sensibles

---

**Version:** 1.0.0  
**Dernière mise à jour:** 2026-01-12
