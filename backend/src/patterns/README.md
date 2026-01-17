# 🔔 Pattern Observer - Documentation

## Vue d'ensemble

Le pattern Observer est utilisé pour gérer les notifications en temps réel lors des événements liés aux rendez-vous médicaux.

### Architecture

```
AppointmentSubject (Singleton)
    ├── MedecinObserver
    ├── PatientObserver
    ├── SecretaireObserver
    └── AdminObserver
```

---

## Classes principales

### 1. AppointmentSubject (Singleton)

**Responsabilité:** Gère la liste des observateurs et diffuse les événements.

**Méthodes:**
- `getInstance()` - Récupère l'instance unique (Singleton)
- `attach(observer)` - Attache un observateur
- `detach(observer)` - Détache un observateur
- `notify(event, data)` - Notifie tous les observateurs
- `listObservers()` - Liste les observateurs attachés

**Exemple:**
```javascript
const { AppointmentSubject } = require('./patterns/Observer');

const subject = AppointmentSubject.getInstance();
subject.notify('APPOINTMENT_CREATED', {
  id: 'rdv-123',
  patientId: 'patient-001',
  medecinId: 'medecin-001',
  dateHeure: '2026-01-20T10:00:00',
  status: 'en_attente'
});
```

---

### 2. Observer (Base)

**Responsabilité:** Classe abstraite pour tous les observateurs.

**Méthodes:**
- `update(event, data)` - Méthode abstraite à override

---

## Observateurs concrets

### 3. MedecinObserver

**Événements écoutés:**
- `APPOINTMENT_CREATED` - Nouveau rendez-vous
- `APPOINTMENT_CANCELLED` - Rendez-vous annulé
- `APPOINTMENT_MODIFIED` - Rendez-vous modifié

**Comportement:**
- Filtre les événements par `medecinId`
- Envoie des notifications email au médecin concerné
- Fournit les détails du rendez-vous

**Exemple de notification:**
```
Nouveau rendez-vous créé
Patient: patient-ahmed-ouahlim
Date: 2026-01-20T10:00:00
Motif: Contrôle dentaire
```

---

### 4. PatientObserver

**Événements écoutés:**
- `APPOINTMENT_CONFIRMED` - Rendez-vous confirmé
- `APPOINTMENT_CANCELLED` - Rendez-vous annulé
- `APPOINTMENT_REMINDER` - Rappel de rendez-vous

**Comportement:**
- Filtre les événements par `patientId`
- Envoie des notifications SMS au patient
- Messages adaptés au contexte

**Exemple de notification:**
```
Votre rendez-vous a été confirmé ✅
Médecin: medecin-rachid-alami
Date: 2026-01-20T10:00:00
Motif: Contrôle dentaire
Merci de vous présenter 10 minutes avant l'heure.
```

---

### 5. SecretaireObserver

**Événements écoutés:**
- **TOUS** les événements

**Comportement:**
- Ne filtre aucun événement
- Envoie des notifications push à la secrétaire
- Messages système avec tous les détails

**Exemple de notification:**
```
[SYSTÈME] Événement: APPOINTMENT_CREATED
RDV ID: rdv-123
Patient: patient-ahmed-ouahlim
Médecin: medecin-rachid-alami
Date: 2026-01-20T10:00:00
Statut: en_attente
```

---

### 6. AdminObserver

**Événements écoutés:**
- **TOUS** les événements

**Comportement:**
- Ne filtre aucun événement
- Log tous les événements dans `logs/observers.log`
- Pour audit et statistiques
- Format JSON structuré

**Exemple de log:**
```json
{
  "timestamp": "2026-01-12T10:30:00.000Z",
  "event": "APPOINTMENT_CREATED",
  "appointmentId": "rdv-123",
  "patientId": "patient-ahmed-ouahlim",
  "medecinId": "medecin-rachid-alami",
  "secretaireId": "secretaire-fatima-chaoui",
  "dateHeure": "2026-01-20T10:00:00",
  "status": "en_attente",
  "motif": "Contrôle dentaire",
  "message": "Nouveau RDV créé par secretaire-fatima-chaoui",
  "metadata": {
    "timestamp": "2026-01-12T10:30:00.000Z",
    "source": "AppointmentSubject"
  }
}
```

---

## Services

### NotificationService

**Méthode:**
```javascript
NotificationService.send(userId, message, type)
```

**Paramètres:**
- `userId` - ID de l'utilisateur destinataire
- `message` - Contenu de la notification
- `type` - Type de notification: `email`, `sms`, `push`

**Exemple:**
```javascript
await NotificationService.send(
  'medecin-rachid-alami',
  'Nouveau rendez-vous créé',
  'email'
);
```

**Note:** Actuellement en mode simulation. En production, intégrer:
- **Email:** SendGrid, AWS SES, Mailgun
- **SMS:** Twilio, Vonage
- **Push:** Firebase Cloud Messaging, OneSignal

---

### LoggingService

**Méthode:**
```javascript
LoggingService.log(entry)
```

**Paramètres:**
- `entry` - Objet contenant les données à logger

**Fichier de log:**
```
backend/logs/observers.log
```

**Exemple:**
```javascript
await LoggingService.log({
  event: 'APPOINTMENT_CREATED',
  appointmentId: 'rdv-123',
  message: 'Nouveau RDV créé'
});
```

---

## Événements disponibles

### APPOINTMENT_CREATED
Déclenché lors de la création d'un nouveau rendez-vous.

**Data:**
```javascript
{
  id: 'rdv-123',
  patientId: 'patient-001',
  medecinId: 'medecin-001',
  secretaireId: 'secretaire-001',
  dateHeure: '2026-01-20T10:00:00',
  duree: 30,
  status: 'en_attente',
  motif: 'Contrôle dentaire',
  dateCreation: '2026-01-12T10:30:00Z'
}
```

**Observateurs notifiés:**
- ✅ MedecinObserver
- ❌ PatientObserver
- ✅ SecretaireObserver
- ✅ AdminObserver

---

### APPOINTMENT_MODIFIED
Déclenché lors de la modification d'un rendez-vous.

**Data:**
```javascript
{
  id: 'rdv-123',
  patientId: 'patient-001',
  medecinId: 'medecin-001',
  secretaireId: 'secretaire-001',
  dateHeure: '2026-01-20T14:00:00', // Modifié
  duree: 30,
  status: 'en_attente',
  motif: 'Contrôle dentaire',
  dateModification: '2026-01-12T11:00:00Z',
  previousStatus: 'en_attente'
}
```

**Observateurs notifiés:**
- ✅ MedecinObserver
- ❌ PatientObserver
- ✅ SecretaireObserver
- ✅ AdminObserver

---

### APPOINTMENT_CONFIRMED
Déclenché lorsqu'un rendez-vous passe au statut "confirmé".

**Data:**
```javascript
{
  id: 'rdv-123',
  patientId: 'patient-001',
  medecinId: 'medecin-001',
  secretaireId: 'secretaire-001',
  dateHeure: '2026-01-20T10:00:00',
  duree: 30,
  status: 'confirme', // Confirmé
  motif: 'Contrôle dentaire',
  dateModification: '2026-01-12T11:00:00Z'
}
```

**Observateurs notifiés:**
- ❌ MedecinObserver
- ✅ PatientObserver
- ✅ SecretaireObserver
- ✅ AdminObserver

---

### APPOINTMENT_CANCELLED
Déclenché lors de l'annulation/suppression d'un rendez-vous.

**Data:**
```javascript
{
  id: 'rdv-123',
  patientId: 'patient-001',
  medecinId: 'medecin-001',
  secretaireId: 'secretaire-001',
  dateHeure: '2026-01-20T10:00:00',
  duree: 30,
  status: 'annule', // Annulé
  motif: 'Contrôle dentaire'
}
```

**Observateurs notifiés:**
- ✅ MedecinObserver
- ✅ PatientObserver
- ✅ SecretaireObserver
- ✅ AdminObserver

---

### APPOINTMENT_REMINDER
Déclenché pour envoyer un rappel (manuel ou automatique).

**Data:**
```javascript
{
  id: 'rdv-123',
  patientId: 'patient-001',
  medecinId: 'medecin-001',
  dateHeure: '2026-01-20T10:00:00',
  status: 'confirme'
}
```

**Observateurs notifiés:**
- ❌ MedecinObserver
- ✅ PatientObserver
- ✅ SecretaireObserver
- ✅ AdminObserver

---

## Utilisation dans les routes

### Initialiser les observateurs

**Route:**
```
POST /api/appointments/observers/init
```

**Exemple:**
```javascript
const response = await fetch('http://localhost:5000/api/appointments/observers/init', {
  method: 'POST'
});

const data = await response.json();
// {
//   success: true,
//   message: 'Observateurs initialisés avec succès',
//   observers: ['MedecinObserver', 'PatientObserver', 'SecretaireObserver', 'AdminObserver'],
//   count: 4
// }
```

---

### Vérifier le statut

**Route:**
```
GET /api/appointments/observers/status
```

**Exemple:**
```javascript
const response = await fetch('http://localhost:5000/api/appointments/observers/status');

const data = await response.json();
// {
//   success: true,
//   initialized: true,
//   observers: ['MedecinObserver', 'PatientObserver', 'SecretaireObserver', 'AdminObserver'],
//   count: 4
// }
```

---

## Flux complet

### 1. Création d'un rendez-vous

```javascript
// 1. Client envoie une requête POST
POST /api/appointments
{
  "patientId": "patient-ahmed-ouahlim",
  "medecinId": "medecin-rachid-alami",
  "secretaireId": "secretaire-fatima-chaoui",
  "dateHeure": "2026-01-20T10:00:00",
  "duree": 30,
  "motif": "Contrôle dentaire"
}

// 2. Route crée le rendez-vous et notifie
appointmentSubject.notify('APPOINTMENT_CREATED', newAppointment);

// 3. Observateurs réagissent
// - MedecinObserver → Email au médecin
// - SecretaireObserver → Notification push
// - AdminObserver → Log dans observers.log
```

---

### 2. Confirmation d'un rendez-vous

```javascript
// 1. Client envoie une requête PUT
PUT /api/appointments/rdv-123
{
  "status": "confirme"
}

// 2. Route met à jour et notifie
appointmentSubject.notify('APPOINTMENT_MODIFIED', updatedAppointment);
appointmentSubject.notify('APPOINTMENT_CONFIRMED', updatedAppointment);

// 3. Observateurs réagissent
// - MedecinObserver → Email de modification
// - PatientObserver → SMS de confirmation
// - SecretaireObserver → Notifications push x2
// - AdminObserver → Logs x2
```

---

### 3. Annulation d'un rendez-vous

```javascript
// 1. Client envoie une requête DELETE
DELETE /api/appointments/rdv-123

// 2. Route supprime et notifie
appointmentSubject.notify('APPOINTMENT_CANCELLED', appointment);

// 3. Observateurs réagissent
// - MedecinObserver → Email d'annulation
// - PatientObserver → SMS d'annulation
// - SecretaireObserver → Notification push
// - AdminObserver → Log de l'annulation
```

---

## Avantages du pattern Observer

✅ **Découplage** - Les routes ne connaissent pas les observateurs  
✅ **Extensibilité** - Facile d'ajouter de nouveaux observateurs  
✅ **Flexibilité** - Chaque observateur filtre ses événements  
✅ **Maintenabilité** - Logique de notification centralisée  
✅ **Testabilité** - Chaque observateur peut être testé indépendamment  

---

## Améliorations futures

- [ ] Queue de messages (RabbitMQ, Redis) pour notifications asynchrones
- [ ] Retry automatique en cas d'échec d'envoi
- [ ] Templates de notifications personnalisables
- [ ] Préférences utilisateur (email/sms/push)
- [ ] Webhooks pour intégrations tierces
- [ ] Statistiques d'engagement (taux d'ouverture, etc.)
- [ ] Support multi-langue pour les notifications
- [ ] Notifications groupées (digest quotidien)

---

**Version:** 1.0.0  
**Dernière mise à jour:** 2026-01-12
