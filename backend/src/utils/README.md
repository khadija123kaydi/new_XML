# 🛠️ Utilitaires Backend

Documentation des fonctions utilitaires pour le backend.

## 📁 Structure

```
utils/
├── xmlValidator.js     # Validation XML/XSD et données
└── README.md          # Ce fichier
```

---

## 📄 xmlValidator.js

Utilitaire de validation XML avec XSD et validation des données avant insertion.

### 🔧 Fonctions Disponibles

#### 1. `validateXMLSchema(xmlPath, xsdPath)`

Valide un fichier XML contre un schéma XSD.

**Paramètres:**
- `xmlPath` (string) - Chemin vers le fichier XML
- `xsdPath` (string) - Chemin vers le fichier XSD

**Retourne:**
```javascript
{
  valid: boolean,
  errors: Array<{
    message: string,
    line: number,
    column: number
  }>
}
```

**Exemple:**

```javascript
const { validateXMLSchema } = require('./utils/xmlValidator');

const result = validateXMLSchema(
  './src/data/xml/users.xml',
  './src/data/xsd/users.xsd'
);

if (result.valid) {
  console.log('✅ XML valide');
} else {
  console.error('❌ Erreurs de validation:');
  result.errors.forEach(error => {
    console.error(`  - ${error.message} (ligne ${error.line})`);
  });
}
```

**Gestion des erreurs:**
- Fichier XML non trouvé
- Fichier XSD non trouvé
- Erreur de parsing XML
- Erreur de parsing XSD
- Erreurs de validation XSD

---

#### 2. `validateAppointmentData(data)`

Valide les données d'un rendez-vous avant insertion dans le XML.

**Paramètres:**
```javascript
{
  patientId: string,      // Requis
  medecinId: string,      // Requis
  secretaireId: string,   // Requis
  date: string,           // Requis (YYYY-MM-DD)
  heure: string,          // Requis (HH:MM, 08:00-18:00)
  duree: number,          // Requis (15-180 minutes)
  status: string,         // Optionnel (confirme|en_attente|annule|termine)
  motif: string,          // Optionnel (max 500 caractères)
  notes: string           // Optionnel
}
```

**Retourne:**
```javascript
{
  valid: boolean,
  errors: Array<{
    field: string,
    message: string
  }>
}
```

**Exemple:**

```javascript
const { validateAppointmentData } = require('./utils/xmlValidator');

const appointmentData = {
  patientId: 'user_004',
  medecinId: 'user_002',
  secretaireId: 'user_003',
  date: '2026-01-20',
  heure: '10:00',
  duree: 30,
  status: 'en_attente',
  motif: 'Consultation dentaire'
};

const result = validateAppointmentData(appointmentData);

if (result.valid) {
  console.log('✅ Données valides');
  // Insérer dans XML
} else {
  console.error('❌ Erreurs de validation:');
  result.errors.forEach(error => {
    console.error(`  - ${error.field}: ${error.message}`);
  });
}
```

**Contraintes validées:**
- ✅ Tous les champs requis présents
- ✅ Types de données corrects
- ✅ Format de date (YYYY-MM-DD)
- ✅ Format d'heure (HH:MM)
- ✅ Heure entre 08:00 et 18:00
- ✅ Durée entre 15 et 180 minutes
- ✅ Statut parmi les valeurs autorisées
- ✅ Motif max 500 caractères

---

#### 3. `validateUserData(data)`

Valide les données d'un utilisateur avant insertion dans le XML.

**Paramètres:**
```javascript
{
  nom: string,            // Requis (max 255 car.)
  prenom: string,         // Requis (max 255 car.)
  email: string,          // Requis (format email)
  password: string,       // Requis (min 8 car.)
  role: string,           // Requis (admin|medecin|secretaire|patient)
  genre: string,          // Requis (homme|femme)
  specialite: string,     // Requis si role=medecin
  dateNaissance: string,  // Optionnel (YYYY-MM-DD)
  adresse: string,        // Optionnel
  telephone: string       // Optionnel (format français/marocain)
}
```

**Retourne:**
```javascript
{
  valid: boolean,
  errors: Array<{
    field: string,
    message: string
  }>
}
```

**Exemple:**

```javascript
const { validateUserData } = require('./utils/xmlValidator');

const userData = {
  nom: 'Alami',
  prenom: 'Rachid',
  email: 'r.alami@example.com',
  password: 'Password123!',
  role: 'medecin',
  genre: 'homme',
  specialite: 'Dentiste',
  telephone: '0612345678'
};

const result = validateUserData(userData);

if (result.valid) {
  console.log('✅ Données valides');
  // Hacher le mot de passe puis insérer dans XML
} else {
  console.error('❌ Erreurs de validation:');
  result.errors.forEach(error => {
    console.error(`  - ${error.field}: ${error.message}`);
  });
}
```

**Contraintes validées:**
- ✅ Tous les champs requis présents
- ✅ Format email valide (regex)
- ✅ Mot de passe min 8 caractères
- ✅ Rôle parmi les valeurs autorisées
- ✅ Genre parmi les valeurs autorisées
- ✅ Spécialité obligatoire pour médecin
- ✅ Format de date de naissance
- ✅ Format de téléphone français/marocain

---

## 🧪 Tests Unitaires

Le fichier contient des tests unitaires commentés. Pour les exécuter :

1. Décommenter la section tests à la fin du fichier
2. Exécuter : `node src/utils/xmlValidator.js`

**Tests inclus:**
- ✅ Validation XML/XSD avec fichier valide
- ✅ Détection de fichier inexistant
- ✅ Validation rendez-vous avec données valides
- ✅ Détection de champs manquants
- ✅ Détection de durée invalide
- ✅ Détection d'heure invalide
- ✅ Validation utilisateur avec données valides
- ✅ Détection d'email invalide
- ✅ Détection de spécialité manquante pour médecin
- ✅ Détection de mot de passe trop court

---

## 📋 Cas d'Usage

### Cas 1: Valider users.xml avant utilisation

```javascript
const path = require('path');
const { validateXMLSchema } = require('./utils/xmlValidator');

const xmlPath = path.join(__dirname, 'data/xml/users.xml');
const xsdPath = path.join(__dirname, 'data/xsd/users.xsd');

const result = validateXMLSchema(xmlPath, xsdPath);

if (!result.valid) {
  console.error('Le fichier users.xml n\'est pas conforme au schéma');
  process.exit(1);
}

console.log('users.xml est valide ✓');
```

### Cas 2: Valider avant création de rendez-vous

```javascript
const { validateAppointmentData } = require('./utils/xmlValidator');

// Dans un contrôleur
const createAppointment = async (req, res, next) => {
  const appointmentData = req.body;
  
  // Valider les données
  const validation = validateAppointmentData(appointmentData);
  
  if (!validation.valid) {
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: validation.errors
    });
  }
  
  // Données valides, continuer avec l'insertion
  // ...
};
```

### Cas 3: Valider avant création d'utilisateur

```javascript
const bcrypt = require('bcrypt');
const { validateUserData } = require('./utils/xmlValidator');

const registerUser = async (req, res, next) => {
  const userData = req.body;
  
  // Valider les données
  const validation = validateUserData(userData);
  
  if (!validation.valid) {
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: validation.errors
    });
  }
  
  // Hacher le mot de passe
  const hashedPassword = await bcrypt.hash(userData.password, 10);
  userData.password = hashedPassword;
  
  // Insérer dans XML
  // ...
};
```

### Cas 4: Validation en chaîne

```javascript
const { 
  validateXMLSchema, 
  validateAppointmentData 
} = require('./utils/xmlValidator');

// Valider les données
const dataValidation = validateAppointmentData(newAppointment);
if (!dataValidation.valid) {
  throw new Error('Données invalides');
}

// Insérer dans XML
await insertAppointmentToXML(newAppointment);

// Valider le fichier XML complet
const xmlValidation = validateXMLSchema(
  './data/xml/appointments.xml',
  './data/xsd/appointments.xsd'
);

if (!xmlValidation.valid) {
  // Rollback de l'insertion
  throw new Error('Le XML résultant n\'est pas valide');
}
```

---

## 🎯 Bonnes Pratiques

### 1. Toujours valider avant insertion

```javascript
// ❌ Mauvais
async function createUser(data) {
  await insertUserToXML(data);  // Pas de validation
}

// ✅ Bon
async function createUser(data) {
  const validation = validateUserData(data);
  if (!validation.valid) {
    throw new ValidationError(validation.errors);
  }
  await insertUserToXML(data);
}
```

### 2. Valider le XML après modifications importantes

```javascript
// Après plusieurs insertions
await insertMultipleAppointments(appointments);

// Valider le fichier complet
const result = validateXMLSchema(
  './data/xml/appointments.xml',
  './data/xsd/appointments.xsd'
);

if (!result.valid) {
  // Log les erreurs et alerter
  logger.error('XML invalide après insertions', result.errors);
}
```

### 3. Utiliser avec le middleware de validation

```javascript
const validateRequest = require('./middleware/validateRequest');
const { validateAppointmentData } = require('./utils/xmlValidator');

// Middleware personnalisé
const validateAppointment = (req, res, next) => {
  const result = validateAppointmentData(req.body);
  
  if (!result.valid) {
    return res.status(400).json({
      success: false,
      errors: result.errors
    });
  }
  
  next();
};

// Dans la route
router.post('/appointments', validateAppointment, createAppointment);
```

---

## 🔍 Détails Techniques

### Bibliothèques Utilisées

- **libxmljs2** : Validation XSD performante
- **xmldom** : Parsing XML (optionnel, pour compatibilité)
- **fs** : Lecture de fichiers
- **path** : Gestion des chemins

### Performance

- Validation XSD : ~10-50ms pour un fichier de 100 entrées
- Validation données : ~1-5ms par objet
- Parser XML : ~5-20ms selon la taille

### Limites

- Fichiers XML max recommandé : 10MB
- Pour fichiers > 10MB, utiliser streaming XML
- Validation XSD complète peut être lente sur gros fichiers

---

## 📚 Références

- [XSD Tutorial](https://www.w3schools.com/xml/schema_intro.asp)
- [libxmljs2 Documentation](https://github.com/marudor/libxmljs2)
- [XML Validation Best Practices](https://www.oxygenxml.com/doc/versions/23.1/ug-editor/topics/xml-schema-validation.html)

---

**Dernière mise à jour**: 12 janvier 2026  
**Version**: 1.0.0
