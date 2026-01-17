# Backend - API de Gestion de Rendez-vous Médicaux

API REST Node.js + Express pour la gestion de rendez-vous médicaux.

## 📁 Structure des Dossiers

```
backend/
├── src/
│   ├── controllers/      # Contrôleurs pour gérer les requêtes HTTP
│   │   ├── authController.js
│   │   ├── appointmentController.js
│   │   ├── userController.js
│   │   └── statisticsController.js
│   │
│   ├── models/           # Modèles de données (gestion XML)
│   │   ├── User.js
│   │   ├── Appointment.js
│   │   └── Notification.js
│   │
│   ├── routes/           # Définition des routes API
│   │   ├── auth.js
│   │   ├── appointments.js
│   │   ├── users.js
│   │   └── statistics.js
│   │
│   ├── services/         # Logique métier
│   │   ├── xmlService.js        # Manipulation XML
│   │   ├── xsdValidator.js      # Validation avec XSD
│   │   ├── xsltTransformer.js   # Transformations XSLT
│   │   ├── authService.js       # Authentification
│   │   └── notificationService.js
│   │
│   ├── middleware/       # Middlewares Express
│   │   ├── auth.js       # Vérification JWT
│   │   ├── roleCheck.js  # Vérification des rôles
│   │   └── validation.js # Validation des données
│   │
│   ├── config/           # Configuration
│   │   ├── database.js   # Configuration XML
│   │   └── jwt.js        # Configuration JWT
│   │
│   ├── utils/            # Fonctions utilitaires
│   │   ├── xmlParser.js
│   │   ├── dateHelper.js
│   │   └── pdfGenerator.js
│   │
│   ├── observers/        # Pattern Observer
│   │   ├── Subject.js           # Interface Subject
│   │   ├── Observer.js          # Interface Observer
│   │   ├── AppointmentSubject.js
│   │   └── NotificationObserver.js
│   │
│   ├── data/             # Données XML
│   │   ├── xml/          # Fichiers de données XML
│   │   │   ├── users.xml
│   │   │   ├── appointments.xml
│   │   │   └── notifications.xml
│   │   │
│   │   ├── xsd/          # Schémas de validation XSD
│   │   │   ├── user.xsd
│   │   │   ├── appointment.xsd
│   │   │   └── notification.xsd
│   │   │
│   │   └── xslt/         # Transformations XSLT
│   │       ├── userList.xslt
│   │       ├── appointmentReport.xslt
│   │       └── statistics.xslt
│   │
│   └── server.js         # Point d'entrée de l'application
│
└── tests/                # Tests unitaires et d'intégration
```

## 🚀 Installation

```bash
npm install
```

## ⚙️ Configuration

Copier `.env.example` vers `.env` et configurer :

```env
PORT=5000
JWT_SECRET=votre_secret_jwt
CORS_ORIGIN=http://localhost:3000
```

## 🏃 Lancement

```bash
# Mode développement
npm run dev

# Mode production
npm start
```

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Inscription
- `POST /api/auth/login` - Connexion
- `POST /api/auth/logout` - Déconnexion

### Appointments
- `GET /api/appointments` - Liste des rendez-vous
- `GET /api/appointments/:id` - Détail d'un rendez-vous
- `POST /api/appointments` - Créer un rendez-vous
- `PUT /api/appointments/:id` - Modifier un rendez-vous
- `DELETE /api/appointments/:id` - Annuler un rendez-vous
- `PUT /api/appointments/:id/validate` - Valider (Médecin)
- `PUT /api/appointments/:id/refuse` - Refuser (Médecin)

### Users
- `GET /api/users` - Liste des utilisateurs (Admin)
- `GET /api/users/:id` - Détail utilisateur
- `PUT /api/users/:id` - Modifier profil
- `DELETE /api/users/:id` - Supprimer (Admin)

### Statistics
- `GET /api/statistics` - Statistiques globales (Admin)

## 🗄️ Gestion des Données XML

### Structure XML des Utilisateurs

```xml
<?xml version="1.0" encoding="UTF-8"?>
<users>
  <user id="1">
    <nom>Dupont</nom>
    <prenom>Jean</prenom>
    <email>jean.dupont@email.com</email>
    <password>hash_bcrypt</password>
    <role>PATIENT</role>
    <genre>M</genre>
  </user>
</users>
```

### Structure XML des Rendez-vous

```xml
<?xml version="1.0" encoding="UTF-8"?>
<appointments>
  <appointment id="1">
    <date>2026-01-15</date>
    <heure>10:00</heure>
    <status>EN_ATTENTE</status>
    <patientId>1</patientId>
  </appointment>
</appointments>
```

## 🎯 Pattern Observer

Le backend implémente le pattern Observer pour les notifications :

```javascript
// Subject notifie tous les observers
appointmentSubject.notifyObservers({
  type: 'APPOINTMENT_CREATED',
  data: appointment
});
```

## 🧪 Tests

```bash
npm test
```

## 📦 Dépendances Principales

- `express` - Framework web
- `xml2js` - Parser XML
- `libxmljs2` - Validation XSD
- `jsonwebtoken` - Authentication JWT
- `bcryptjs` - Hachage de mots de passe
- `cors` - CORS middleware
- `dotenv` - Variables d'environnement
