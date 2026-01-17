# 📋 Documentation des Routes API

## Table des matières
1. [Routes Rendez-vous](#routes-rendez-vous)
2. [Exemples d'utilisation](#exemples-dutilisation)
3. [Codes de réponse](#codes-de-réponse)
4. [Gestion des erreurs](#gestion-des-erreurs)

---

## Routes Rendez-vous

### 📍 Base URL
```
http://localhost:5000/api/appointments
```

### 🔍 GET /api/appointments
Récupère tous les rendez-vous avec filtres optionnels

**Query Parameters:**
- `status` (string, optionnel): Filtrer par statut
  - Valeurs possibles: `confirme`, `en_attente`, `annule`, `termine`
- `medecinId` (string, optionnel): Filtrer par ID du médecin
- `patientId` (string, optionnel): Filtrer par ID du patient
- `secretaireId` (string, optionnel): Filtrer par ID de la secrétaire
- `sort` (string, optionnel): Ordre de tri par date
  - `desc` (défaut): Du plus récent au plus ancien
  - `asc`: Du plus ancien au plus récent

**Exemples de requêtes:**
```bash
# Tous les rendez-vous
GET /api/appointments

# Rendez-vous confirmés uniquement
GET /api/appointments?status=confirme

# Rendez-vous d'un médecin spécifique
GET /api/appointments?medecinId=medecin-rachid-alami

# Rendez-vous d'un patient, triés par date croissante
GET /api/appointments?patientId=patient-ahmed-ouahlim&sort=asc

# Rendez-vous confirmés d'un médecin
GET /api/appointments?status=confirme&medecinId=medecin-rachid-alami
```

**Réponse réussie (200):**
```json
{
  "success": true,
  "count": 10,
  "data": [
    {
      "id": "rdv-1736686800000-123",
      "patientId": "patient-ahmed-ouahlim",
      "medecinId": "medecin-rachid-alami",
      "secretaireId": "secretaire-fatima-chaoui",
      "dateHeure": "2026-01-20T10:00:00",
      "duree": 30,
      "status": "confirme",
      "motif": "Contrôle dentaire annuel",
      "dateCreation": "2026-01-12T08:30:00Z",
      "dateModification": "2026-01-13T09:15:00Z"
    }
  ],
  "filters": {
    "status": "confirme",
    "medecinId": null,
    "patientId": null,
    "secretaireId": null
  },
  "sort": "desc"
}
```

---

### 🔍 GET /api/appointments/:id
Récupère un rendez-vous par son ID

**Paramètres:**
- `id` (string, requis): ID du rendez-vous

**Exemple de requête:**
```bash
GET /api/appointments/rdv-1736686800000-123
```

**Réponse réussie (200):**
```json
{
  "success": true,
  "data": {
    "id": "rdv-1736686800000-123",
    "patientId": "patient-ahmed-ouahlim",
    "medecinId": "medecin-rachid-alami",
    "secretaireId": "secretaire-fatima-chaoui",
    "dateHeure": "2026-01-20T10:00:00",
    "duree": 30,
    "status": "confirme",
    "motif": "Contrôle dentaire annuel",
    "dateCreation": "2026-01-12T08:30:00Z"
  }
}
```

**Erreur (404):**
```json
{
  "success": false,
  "message": "Rendez-vous avec l'ID rdv-xxxxx non trouvé"
}
```

---

### ➕ POST /api/appointments
Crée un nouveau rendez-vous

**Corps de la requête (JSON):**
```json
{
  "patientId": "patient-ahmed-ouahlim",
  "medecinId": "medecin-rachid-alami",
  "secretaireId": "secretaire-fatima-chaoui",
  "dateHeure": "2026-01-25T14:30:00",
  "duree": 45,
  "motif": "Consultation pour douleur dentaire"
}
```

**Champs:**
- `patientId` (string, requis): ID du patient (doit exister dans users.xml avec role="patient")
- `medecinId` (string, requis): ID du médecin (doit exister avec role="medecin")
- `secretaireId` (string, requis): ID de la secrétaire (doit exister avec role="secretaire")
- `dateHeure` (string, requis): Date et heure au format ISO 8601 (entre 08:00 et 17:59)
- `duree` (number, requis): Durée en minutes (entre 15 et 180)
- `status` (string, optionnel): Statut (défaut: "en_attente")
  - Valeurs: `confirme`, `en_attente`, `annule`, `termine`
- `motif` (string, optionnel): Description (max 500 caractères)

**Note:** Les champs `id` et `dateCreation` sont générés automatiquement.

**Exemple de requête:**
```bash
POST /api/appointments
Content-Type: application/json

{
  "patientId": "patient-ahmed-ouahlim",
  "medecinId": "medecin-rachid-alami",
  "secretaireId": "secretaire-fatima-chaoui",
  "dateHeure": "2026-01-25T14:30:00",
  "duree": 45,
  "motif": "Consultation pour douleur dentaire"
}
```

**Réponse réussie (201):**
```json
{
  "success": true,
  "message": "Rendez-vous créé avec succès",
  "data": {
    "id": "rdv-1736697600000-456",
    "patientId": "patient-ahmed-ouahlim",
    "medecinId": "medecin-rachid-alami",
    "secretaireId": "secretaire-fatima-chaoui",
    "dateHeure": "2026-01-25T14:30:00",
    "duree": 45,
    "status": "en_attente",
    "motif": "Consultation pour douleur dentaire",
    "dateCreation": "2026-01-12T10:45:23.123Z"
  }
}
```

**Erreur de validation (400):**
```json
{
  "success": false,
  "message": "Données du rendez-vous invalides",
  "errors": [
    "Le champ patientId est requis.",
    "Le format de dateHeure doit être YYYY-MM-DDTHH:MM:SS et l'heure entre 08:00 et 17:59.",
    "La durée doit être un entier entre 15 et 180 minutes."
  ]
}
```

**Erreur utilisateur non trouvé (404):**
```json
{
  "success": false,
  "message": "Patient avec l'ID patient-xxxxx non trouvé"
}
```

**Erreur de rôle (400):**
```json
{
  "success": false,
  "message": "L'utilisateur spécifié comme médecin n'a pas le rôle médecin"
}
```

---

### ✏️ PUT /api/appointments/:id
Modifie un rendez-vous existant

**Paramètres:**
- `id` (string, requis): ID du rendez-vous à modifier

**Corps de la requête (JSON):**
```json
{
  "status": "confirme",
  "dateHeure": "2026-01-25T15:00:00",
  "motif": "Consultation pour douleur dentaire - Urgence"
}
```

**Note:** 
- Vous pouvez envoyer uniquement les champs à modifier
- Les champs `id` et `dateCreation` ne peuvent pas être modifiés
- Le champ `dateModification` est ajouté automatiquement

**Exemple de requête:**
```bash
PUT /api/appointments/rdv-1736697600000-456
Content-Type: application/json

{
  "status": "confirme",
  "motif": "Consultation confirmée - Urgence"
}
```

**Réponse réussie (200):**
```json
{
  "success": true,
  "message": "Rendez-vous modifié avec succès",
  "data": {
    "id": "rdv-1736697600000-456",
    "patientId": "patient-ahmed-ouahlim",
    "medecinId": "medecin-rachid-alami",
    "secretaireId": "secretaire-fatima-chaoui",
    "dateHeure": "2026-01-25T14:30:00",
    "duree": 45,
    "status": "confirme",
    "motif": "Consultation confirmée - Urgence",
    "dateCreation": "2026-01-12T10:45:23.123Z",
    "dateModification": "2026-01-12T11:30:15.789Z"
  }
}
```

**Erreur (404):**
```json
{
  "success": false,
  "message": "Rendez-vous avec l'ID rdv-xxxxx non trouvé"
}
```

---

### 🗑️ DELETE /api/appointments/:id
Supprime un rendez-vous

**Paramètres:**
- `id` (string, requis): ID du rendez-vous à supprimer

**Exemple de requête:**
```bash
DELETE /api/appointments/rdv-1736697600000-456
```

**Réponse réussie (200):**
```json
{
  "success": true,
  "message": "Rendez-vous supprimé avec succès",
  "data": {
    "id": "rdv-1736697600000-456",
    "patientId": "patient-ahmed-ouahlim",
    "medecinId": "medecin-rachid-alami",
    "secretaireId": "secretaire-fatima-chaoui",
    "dateHeure": "2026-01-25T14:30:00",
    "duree": 45,
    "status": "annule",
    "motif": "Annulé par le patient",
    "dateCreation": "2026-01-12T10:45:23.123Z"
  }
}
```

**Erreur (404):**
```json
{
  "success": false,
  "message": "Rendez-vous avec l'ID rdv-xxxxx non trouvé"
}
```

---

## Exemples d'utilisation

### Avec cURL

**Lister tous les rendez-vous:**
```bash
curl http://localhost:5000/api/appointments
```

**Créer un rendez-vous:**
```bash
curl -X POST http://localhost:5000/api/appointments \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "patient-ahmed-ouahlim",
    "medecinId": "medecin-rachid-alami",
    "secretaireId": "secretaire-fatima-chaoui",
    "dateHeure": "2026-01-25T14:30:00",
    "duree": 45,
    "motif": "Consultation dentaire"
  }'
```

**Modifier un rendez-vous:**
```bash
curl -X PUT http://localhost:5000/api/appointments/rdv-1736697600000-456 \
  -H "Content-Type: application/json" \
  -d '{"status": "confirme"}'
```

**Supprimer un rendez-vous:**
```bash
curl -X DELETE http://localhost:5000/api/appointments/rdv-1736697600000-456
```

### Avec JavaScript (Fetch API)

**Lister les rendez-vous confirmés:**
```javascript
fetch('http://localhost:5000/api/appointments?status=confirme')
  .then(response => response.json())
  .then(data => console.log(data))
  .catch(error => console.error('Erreur:', error));
```

**Créer un rendez-vous:**
```javascript
fetch('http://localhost:5000/api/appointments', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    patientId: 'patient-ahmed-ouahlim',
    medecinId: 'medecin-rachid-alami',
    secretaireId: 'secretaire-fatima-chaoui',
    dateHeure: '2026-01-25T14:30:00',
    duree: 45,
    motif: 'Consultation dentaire'
  })
})
  .then(response => response.json())
  .then(data => console.log(data))
  .catch(error => console.error('Erreur:', error));
```

**Modifier un rendez-vous:**
```javascript
fetch('http://localhost:5000/api/appointments/rdv-1736697600000-456', {
  method: 'PUT',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    status: 'confirme',
    motif: 'Consultation confirmée'
  })
})
  .then(response => response.json())
  .then(data => console.log(data))
  .catch(error => console.error('Erreur:', error));
```

---

## Codes de réponse

| Code | Signification | Utilisation |
|------|---------------|-------------|
| 200 | OK | Requête réussie (GET, PUT, DELETE) |
| 201 | Created | Ressource créée avec succès (POST) |
| 400 | Bad Request | Données invalides, erreur de validation |
| 404 | Not Found | Ressource non trouvée |
| 500 | Internal Server Error | Erreur serveur |

---

## Gestion des erreurs

Toutes les erreurs suivent le même format de réponse:

```json
{
  "success": false,
  "message": "Description de l'erreur",
  "errors": ["Détail erreur 1", "Détail erreur 2"],
  "error": "Stack trace (uniquement en développement)"
}
```

### Types d'erreurs courantes

**1. Validation des données:**
```json
{
  "success": false,
  "message": "Données du rendez-vous invalides",
  "errors": [
    "Le champ patientId est requis.",
    "La durée doit être un entier entre 15 et 180 minutes."
  ]
}
```

**2. Ressource non trouvée:**
```json
{
  "success": false,
  "message": "Rendez-vous avec l'ID rdv-xxxxx non trouvé"
}
```

**3. Utilisateur non trouvé ou rôle incorrect:**
```json
{
  "success": false,
  "message": "Patient avec l'ID patient-xxxxx non trouvé"
}
```

**4. Erreur serveur:**
```json
{
  "success": false,
  "message": "Erreur lors de la création du rendez-vous",
  "error": "XMLParseError: ... (détails en mode développement uniquement)"
}
```

---

## Validation des données

### Contraintes sur les rendez-vous

**Champs requis:**
- `patientId`: Doit exister dans users.xml avec `role="patient"`
- `medecinId`: Doit exister dans users.xml avec `role="medecin"`
- `secretaireId`: Doit exister dans users.xml avec `role="secretaire"`
- `dateHeure`: Format ISO 8601, heure entre 08:00 et 17:59
- `duree`: Entier entre 15 et 180 minutes

**Champs optionnels:**
- `status`: `confirme`, `en_attente`, `annule`, `termine` (défaut: `en_attente`)
- `motif`: Chaîne de max 500 caractères

**Champs auto-générés:**
- `id`: Généré automatiquement (format: `rdv-{timestamp}-{random}`)
- `dateCreation`: Date/heure actuelle au moment de la création
- `dateModification`: Date/heure actuelle lors de chaque modification

---

## Backups automatiques

Le système crée automatiquement un backup avant chaque modification du fichier XML:

**Fichiers de backup créés:**
- `appointments.xml.backup`: Dernière version
- `appointments.xml.backup.{timestamp}`: Version horodatée

**Restauration:**
Si une erreur survient lors de l'écriture, le backup est automatiquement restauré.

---

## Logs serveur

Toutes les opérations sont loggées dans la console avec des couleurs:

```
📋 GET /api/appointments - Récupération des rendez-vous...
   Filtre status: confirme (5 résultats)
✅ 5 rendez-vous trouvés

📋 POST /api/appointments - Création d'un rendez-vous...
✅ Rendez-vous rdv-1736697600000-456 créé avec succès

📋 PUT /api/appointments/rdv-1736697600000-456 - Modification...
✅ Rendez-vous rdv-1736697600000-456 modifié avec succès

📋 DELETE /api/appointments/rdv-1736697600000-456 - Suppression...
✅ Rendez-vous rdv-1736697600000-456 supprimé avec succès

❌ Erreur GET /api/appointments: Fichier XML non trouvé
```

---

## Prochaines étapes

### Routes à implémenter:
- [ ] `/api/users` - Gestion des utilisateurs
- [ ] `/api/auth` - Authentification JWT
- [ ] `/api/statistics` - Statistiques des rendez-vous
- [ ] `/api/notifications` - Notifications en temps réel (Observer pattern)

### Améliorations prévues:
- [ ] Authentification JWT sur toutes les routes
- [ ] Autorisation basée sur les rôles (RBAC)
- [ ] Pagination pour les listes
- [ ] Recherche textuelle sur les motifs
- [ ] Webhooks pour notifications
- [ ] Export PDF des rendez-vous
- [ ] Transformation XSLT pour rapports

---

**Documentation mise à jour:** 2026-01-12  
**Version de l'API:** 1.0.0
