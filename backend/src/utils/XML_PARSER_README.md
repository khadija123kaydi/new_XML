# 📄 XML Parser - Documentation

## Vue d'ensemble

Le module `xmlParser.js` fournit des fonctions utilitaires pour manipuler facilement les fichiers XML utilisés dans l'application médicale.

## Installation

Les dépendances nécessaires :

```bash
npm install xml2js
```

## Fonctions disponibles

### 1. `readXMLFile(filePath)`

Lit et parse un fichier XML en objet JavaScript.

**Paramètres :**
- `filePath` (string) : Chemin vers le fichier XML

**Retourne :** `Promise<Object>` - Objet JavaScript parsé

**Exemple :**
```javascript
const { readXMLFile } = require('./utils/xmlParser');

const data = await readXMLFile('./data/xml/users.xml');
console.log(data.users.user); // Tableau d'utilisateurs
```

**Gestion des erreurs :**
- Fichier non trouvé
- Erreur de parsing XML
- Erreur de lecture

---

### 2. `writeXMLFile(filePath, data, createBackup)`

Convertit un objet JavaScript en XML et l'écrit dans un fichier.

**Paramètres :**
- `filePath` (string) : Chemin vers le fichier XML
- `data` (Object) : Objet JavaScript à convertir
- `createBackup` (boolean, optionnel) : Créer un backup avant d'écrire (défaut: true)

**Retourne :** `Promise<void>`

**Exemple :**
```javascript
const data = {
  users: {
    user: [
      { id: 'user_001', nom: 'Doe', prenom: 'John', email: 'john@example.com' }
    ]
  }
};

await writeXMLFile('./data/xml/users.xml', data, true);
// Créé automatiquement un backup : users_backup_2026-01-12T10-30-00.xml
```

**Fonctionnalités :**
- Création automatique de backup avec timestamp
- Formatage XML avec indentation
- Ajout automatique de la déclaration XML
- Ajout automatique des références XSD

---

### 3. `findById(xmlData, id, elementName)`

Trouve un élément par son ID dans les données XML parsées.

**Paramètres :**
- `xmlData` (Object) : Données XML parsées
- `id` (string) : ID à rechercher
- `elementName` (string) : Nom de l'élément (ex: 'user', 'appointment')

**Retourne :** `Object|null` - Élément trouvé ou null

**Exemple :**
```javascript
const data = await readXMLFile('./data/xml/users.xml');
const user = findById(data, 'admin-mohammed-alaoui', 'user');

if (user) {
  console.log(user.nom, user.prenom); // Mohammed Alaoui
}
```

---

### 4. `filterByField(xmlData, field, value, elementName)`

Filtre les éléments par un champ et sa valeur.

**Paramètres :**
- `xmlData` (Object) : Données XML parsées
- `field` (string) : Nom du champ à filtrer
- `value` (any) : Valeur à rechercher
- `elementName` (string) : Nom de l'élément

**Retourne :** `Array` - Tableau d'éléments filtrés

**Exemple :**
```javascript
const data = await readXMLFile('./data/xml/users.xml');

// Trouver tous les médecins
const medecins = filterByField(data, 'role', 'medecin', 'user');
console.log(medecins); // [{ id: 'medecin-...', ... }]

// Trouver tous les utilisateurs actifs
const actifs = filterByField(data, 'actif', 'true', 'user');
```

**Support des champs imbriqués :**
```javascript
// Si vous avez des données imbriquées
const filtered = filterByField(data, 'adresse.ville', 'Casablanca', 'user');
```

---

### 5. `getAllElements(xmlData, elementName)`

Récupère tous les éléments d'un type.

**Paramètres :**
- `xmlData` (Object) : Données XML parsées
- `elementName` (string) : Nom de l'élément

**Retourne :** `Array` - Tableau de tous les éléments

**Exemple :**
```javascript
const data = await readXMLFile('./data/xml/appointments.xml');
const allAppointments = getAllElements(data, 'appointment');
console.log(allAppointments.length); // 10
```

---

### 6. `addElement(xmlData, newElement, elementName)`

Ajoute un nouvel élément aux données XML.

**Paramètres :**
- `xmlData` (Object) : Données XML parsées
- `newElement` (Object) : Nouvel élément à ajouter
- `elementName` (string) : Nom de l'élément

**Retourne :** `Object` - Données XML modifiées

**Exemple :**
```javascript
const data = await readXMLFile('./data/xml/users.xml');

const newUser = {
  id: 'user-007',
  nom: 'Nouveau',
  prenom: 'User',
  email: 'nouveau@example.com',
  password: 'hashed_password',
  role: 'patient',
  genre: 'homme',
  adresse: '123 Rue Test',
  telephone: '0612345678',
  dateInscription: new Date().toISOString(),
  actif: 'true'
};

const updatedData = addElement(data, newUser, 'user');
await writeXMLFile('./data/xml/users.xml', updatedData);
```

---

### 7. `updateElement(xmlData, id, updates, elementName)`

Met à jour un élément par son ID.

**Paramètres :**
- `xmlData` (Object) : Données XML parsées
- `id` (string) : ID de l'élément à modifier
- `updates` (Object) : Champs à mettre à jour
- `elementName` (string) : Nom de l'élément

**Retourne :** `Object` - Données XML modifiées

**Exemple :**
```javascript
const data = await readXMLFile('./data/xml/users.xml');

const updatedData = updateElement(
  data,
  'user-007',
  { 
    email: 'newemail@example.com',
    telephone: '0698765432'
  },
  'user'
);

await writeXMLFile('./data/xml/users.xml', updatedData);
```

---

### 8. `deleteElement(xmlData, id, elementName)`

Supprime un élément par son ID.

**Paramètres :**
- `xmlData` (Object) : Données XML parsées
- `id` (string) : ID de l'élément à supprimer
- `elementName` (string) : Nom de l'élément

**Retourne :** `Object` - Données XML modifiées

**Exemple :**
```javascript
const data = await readXMLFile('./data/xml/users.xml');

const updatedData = deleteElement(data, 'user-007', 'user');
await writeXMLFile('./data/xml/users.xml', updatedData);
```

---

## Exemple complet : Workflow CRUD

```javascript
const {
  readXMLFile,
  writeXMLFile,
  getAllElements,
  findById,
  addElement,
  updateElement,
  deleteElement
} = require('./utils/xmlParser');

async function manageAppointments() {
  try {
    // 1. LIRE tous les rendez-vous
    const data = await readXMLFile('./data/xml/appointments.xml');
    const appointments = getAllElements(data, 'appointment');
    console.log(`Total rendez-vous : ${appointments.length}`);
    
    // 2. RECHERCHER un rendez-vous par ID
    const appt = findById(data, 'appointment-1736510400000', 'appointment');
    if (appt) {
      console.log('Rendez-vous trouvé:', appt);
    }
    
    // 3. CRÉER un nouveau rendez-vous
    const newAppointment = {
      id: `appointment-${Date.now()}`,
      patientId: 'patient-ahmed-ouahlim',
      medecinId: 'medecin-rachid-alami',
      secretaireId: 'secretaire-fatima-chaoui',
      dateHeure: '2026-01-20T14:00:00',
      duree: '60',
      status: 'en_attente',
      motif: 'Consultation de suivi',
      dateCreation: new Date().toISOString()
    };
    
    let updatedData = addElement(data, newAppointment, 'appointment');
    await writeXMLFile('./data/xml/appointments.xml', updatedData, true);
    console.log('Rendez-vous créé avec succès');
    
    // 4. MODIFIER un rendez-vous
    updatedData = await readXMLFile('./data/xml/appointments.xml');
    updatedData = updateElement(
      updatedData,
      newAppointment.id,
      { 
        status: 'confirme',
        dateModification: new Date().toISOString()
      },
      'appointment'
    );
    await writeXMLFile('./data/xml/appointments.xml', updatedData, true);
    console.log('Rendez-vous modifié avec succès');
    
    // 5. SUPPRIMER un rendez-vous
    updatedData = await readXMLFile('./data/xml/appointments.xml');
    updatedData = deleteElement(updatedData, newAppointment.id, 'appointment');
    await writeXMLFile('./data/xml/appointments.xml', updatedData, true);
    console.log('Rendez-vous supprimé avec succès');
    
  } catch (error) {
    console.error('Erreur:', error.message);
  }
}

// Exécuter
manageAppointments();
```

---

## Gestion des erreurs

Toutes les fonctions utilisent `try/catch` et lancent des erreurs explicites :

```javascript
try {
  const data = await readXMLFile('./data/xml/users.xml');
  // ...
} catch (error) {
  if (error.message.includes('non trouvé')) {
    console.error('Fichier introuvable');
  } else if (error.message.includes('parsing')) {
    console.error('XML invalide');
  } else {
    console.error('Erreur inconnue:', error.message);
  }
}
```

---

## Backups automatiques

Par défaut, `writeXMLFile` crée un backup avant d'écrire :

```
data/xml/users.xml
data/xml/users_backup_2026-01-12T10-30-00-123Z.xml
data/xml/users_backup_2026-01-12T14-15-30-456Z.xml
```

Pour désactiver les backups :

```javascript
await writeXMLFile('./data/xml/users.xml', data, false);
```

---

## Structure des données XML parsées

### Utilisateurs

```javascript
{
  users: {
    user: [
      {
        id: 'user-001',
        nom: 'Doe',
        prenom: 'John',
        email: 'john@example.com',
        password: 'hashed_password',
        role: 'patient',
        genre: 'homme',
        adresse: '123 Rue Test',
        telephone: '0612345678',
        dateInscription: '2026-01-12T10:00:00Z',
        actif: 'true'
      }
    ]
  }
}
```

### Rendez-vous

```javascript
{
  appointments: {
    appointment: [
      {
        id: 'appointment-001',
        patientId: 'patient-ahmed-ouahlim',
        medecinId: 'medecin-rachid-alami',
        secretaireId: 'secretaire-fatima-chaoui',
        dateHeure: '2026-01-15T10:00:00',
        duree: '45',
        status: 'confirme',
        motif: 'Consultation',
        dateCreation: '2026-01-10T09:00:00Z',
        dateModification: '2026-01-11T14:30:00Z'
      }
    ]
  }
}
```

---

## Bonnes pratiques

### ✅ Faire

- Toujours valider les données avant de les écrire
- Créer des backups pour les modifications importantes
- Utiliser `async/await` avec `try/catch`
- Vérifier que l'élément existe avant de le modifier/supprimer

### ❌ Ne pas faire

- Ne pas modifier directement les fichiers XML à la main
- Ne pas oublier de gérer les erreurs
- Ne pas désactiver les backups sans raison valable
- Ne pas utiliser `findById` dans une boucle (performance)

---

## Performance

Pour de meilleures performances :

```javascript
// ❌ Mauvais : Lire le fichier à chaque fois
for (const id of ids) {
  const data = await readXMLFile('./users.xml'); // Lecture répétée
  const user = findById(data, id, 'user');
}

// ✅ Bon : Lire une fois, filtrer plusieurs fois
const data = await readXMLFile('./users.xml'); // Lecture unique
const users = ids.map(id => findById(data, id, 'user'));
```

---

## Tests

Pour tester les fonctions, créez un fichier de test :

```javascript
// test/xmlParser.test.js
const { readXMLFile, writeXMLFile, findById } = require('../src/utils/xmlParser');

test('Lecture fichier XML', async () => {
  const data = await readXMLFile('./data/xml/users.xml');
  expect(data).toBeDefined();
  expect(data.users).toBeDefined();
});

test('Recherche par ID', async () => {
  const data = await readXMLFile('./data/xml/users.xml');
  const user = findById(data, 'admin-mohammed-alaoui', 'user');
  expect(user).toBeDefined();
  expect(user.role).toBe('admin');
});
```

---

## Support

Pour toute question ou problème, consultez :
- La documentation XSD : `backend/src/data/xsd/`
- Les exemples XML : `backend/src/data/xml/`
- Le validateur : `backend/src/utils/xmlValidator.js`
