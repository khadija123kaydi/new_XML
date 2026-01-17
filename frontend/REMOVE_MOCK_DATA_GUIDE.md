# 🔄 Guide de Remplacement des Données Mock par les Données XML

## ✅ Fichiers modifiés

### 1. **Dashboard** - `frontend/app/dashboard/page.js` ✅ FAIT

**Changements :**
- ✅ Remplacé les données mock par `api.get('/appointments')` et `api.get('/users')`
- ✅ Enrichissement des rendez-vous avec les noms des patients et médecins
- ✅ Filtrage par rôle utilisateur (médecin voit ses RDV, patient voit ses RDV)
- ✅ Calcul des statistiques réelles (total RDV, RDV aujourd'hui, patients, médecins)
- ✅ Comptage des statuts depuis les vraies données

---

## 📋 Fichiers à modifier

### 2. **Appointments Page** - `frontend/app/dashboard/appointments/page.js`

**À faire :**
```javascript
// Remplacer les mock appointments par :
const response = await api.get('/appointments');
const appointments = response.data.data;

// Enrichir avec les noms des users
const usersResponse = await api.get('/users');
const users = usersResponse.data.data;

// Pour créer un RDV :
await api.post('/appointments', {
  patientId,
  medecinId,
  date,
  heure,
  duree,
  motif,
  notes,
  status: 'en_attente'
});

// Pour modifier :
await api.put(`/appointments/${id}`, updatedData);

// Pour supprimer :
await api.delete(`/appointments/${id}`);
```

---

### 3. **Users Page** - `frontend/app/dashboard/users/page.js`

**À faire :**
```javascript
// Récupérer les users
const response = await api.get('/users');
const users = response.data.data;

// Filtrer par rôle si nécessaire
const filteredUsers = users.filter(u => u.role === selectedRole);

// Créer un user
await api.post('/users', {
  nom,
  prenom,
  email,
  password,
  role,
  telephone,
  // ... autres champs
});

// Modifier
await api.put(`/users/${id}`, updatedData);

// Supprimer (soft delete)
await api.delete(`/users/${id}`);
```

---

### 4. **Patients Page** - `frontend/app/dashboard/patients/page.js`

**À faire :**
```javascript
// Récupérer les patients
const response = await api.get('/users?role=patient');
const patients = response.data.data;

// Ou filtrer côté client
const allUsers = await api.get('/users');
const patients = allUsers.data.data.filter(u => u.role === 'patient');
```

---

### 5. **Reports Page** - `frontend/app/reports/page.js`

**À faire :**
```javascript
// Récupérer les données pour les rapports
const appointmentsResponse = await api.get('/appointments');
const usersResponse = await api.get('/users');

// Utiliser les routes XSLT pour générer les rapports
const htmlReport = await api.get('/xslt/appointments/html');
const pdfReport = await api.get('/xslt/appointments/pdf', { responseType: 'blob' });
```

---

## 🔧 Structure des données de l'API

### Appointments (depuis XML)
```javascript
{
  id: "rdv_001",
  patientId: "user_004",
  medecinId: "user_002",
  secretaireId: "user_003",
  date: "2026-01-12",
  heure: "09:30",
  duree: 30,
  status: "confirme", // confirme, en_attente, annule, termine
  motif: "Urgence dentaire",
  notes: "Patient confirmé",
  dateCreation: "2026-01-11T17:30:00",
  dateModification: "2026-01-12T08:15:00"
}
```

### Users (depuis XML)
```javascript
{
  id: "user_001",
  nom: "Bennani",
  prenom: "Karim",
  email: "admin@medical.ma",
  role: "admin", // admin, medecin, secretaire, patient
  genre: "homme",
  telephone: "0612345678",
  // Pour médecins :
  specialite: "Dentiste",
  // Pour patients :
  dateNaissance: "1985-03-15",
  adresse: "12 Rue Al Massira, Casablanca"
}
```

---

## 🚀 Exemple complet - Appointments Page

```javascript
'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import api from '../../../utils/api';
import { useToast } from '../../../components/common/Toast';

export default function AppointmentsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [appointments, setAppointments] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch data
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch appointments
        const appointmentsRes = await api.get('/appointments');
        const appointmentsData = appointmentsRes.data.data || [];
        
        // Fetch users
        const usersRes = await api.get('/users');
        const usersData = usersRes.data.data || [];
        
        // Create user map
        const userMap = {};
        usersData.forEach(u => {
          userMap[u.id] = u;
        });
        
        // Enrich appointments
        const enriched = appointmentsData.map(apt => ({
          ...apt,
          patientName: `${userMap[apt.patientId]?.prenom} ${userMap[apt.patientId]?.nom}`,
          medecinName: `Dr. ${userMap[apt.medecinId]?.nom}`,
        }));
        
        // Filter by role
        let filtered = enriched;
        if (user.role === 'medecin') {
          filtered = enriched.filter(apt => apt.medecinId === user.id);
        } else if (user.role === 'patient') {
          filtered = enriched.filter(apt => apt.patientId === user.id);
        }
        
        setAppointments(filtered);
        setUsers(usersData);
        setLoading(false);
      } catch (err) {
        setError('Erreur lors du chargement');
        setLoading(false);
        toast.error('Impossible de charger les données');
      }
    };
    
    if (user) {
      fetchData();
    }
  }, [user]);

  // Create appointment
  const handleCreate = async (formData) => {
    try {
      const response = await api.post('/appointments', {
        patientId: formData.patientId,
        medecinId: formData.medecinId,
        date: formData.date,
        heure: formData.heure,
        duree: parseInt(formData.duree),
        motif: formData.motif,
        notes: formData.notes || '',
        status: 'en_attente',
      });
      
      toast.success('Rendez-vous créé avec succès !');
      
      // Refresh data
      // ... refetch
    } catch (err) {
      toast.error('Erreur lors de la création');
    }
  };

  // Update appointment
  const handleUpdate = async (id, formData) => {
    try {
      await api.put(`/appointments/${id}`, formData);
      toast.success('Rendez-vous modifié !');
      // Refresh
    } catch (err) {
      toast.error('Erreur lors de la modification');
    }
  };

  // Delete appointment
  const handleDelete = async (id) => {
    try {
      await api.delete(`/appointments/${id}`);
      toast.success('Rendez-vous supprimé !');
      // Refresh
    } catch (err) {
      toast.error('Erreur lors de la suppression');
    }
  };

  if (loading) return <div>Chargement...</div>;
  if (error) return <div>{error}</div>;

  return (
    <div>
      {/* Votre UI ici */}
    </div>
  );
}
```

---

## 📝 Checklist de migration

### Dashboard ✅
- [x] Fetch appointments depuis API
- [x] Fetch users depuis API
- [x] Enrichir avec noms
- [x] Filtrer par rôle
- [x] Calculer statistiques réelles

### Appointments Page
- [ ] Remplacer mock data par API calls
- [ ] Implémenter Create avec API
- [ ] Implémenter Update avec API
- [ ] Implémenter Delete avec API
- [ ] Enrichir avec noms des users
- [ ] Filtrer par rôle

### Users Page
- [ ] Fetch depuis `/users`
- [ ] Implémenter CRUD complet
- [ ] Gérer les rôles
- [ ] Hash passwords côté backend

### Patients Page
- [ ] Fetch patients (`role=patient`)
- [ ] Afficher historique RDV
- [ ] Implémenter CRUD

### Reports Page
- [ ] Utiliser routes XSLT
- [ ] Générer PDF depuis API
- [ ] Filtrer données réelles

---

## 🔒 Sécurité

**Important :**
- ✅ Le token JWT est automatiquement ajouté aux requêtes (interceptor)
- ✅ Les erreurs 401 redirigent vers `/login`
- ✅ Les mots de passe sont hashés côté backend (bcrypt)
- ✅ Validation des données côté backend (XSD)

---

## 🎯 Endpoints API disponibles

### Appointments
- `GET /api/appointments` - Liste tous les RDV
- `GET /api/appointments?status=confirme` - Filtrer par statut
- `GET /api/appointments/:id` - Un RDV
- `POST /api/appointments` - Créer
- `PUT /api/appointments/:id` - Modifier
- `DELETE /api/appointments/:id` - Supprimer

### Users
- `GET /api/users` - Liste tous les users
- `GET /api/users?role=patient` - Filtrer par rôle
- `GET /api/users/:id` - Un user
- `POST /api/users` - Créer
- `PUT /api/users/:id` - Modifier
- `DELETE /api/users/:id` - Soft delete

### Auth
- `POST /api/auth/login` - Connexion
- `GET /api/auth/me` - User connecté
- `POST /api/auth/logout` - Déconnexion

### XSLT Reports
- `GET /api/xslt/appointments/html` - Rapport HTML
- `GET /api/xslt/appointments/pdf` - Rapport PDF
- `GET /api/xslt/appointments/calendar` - Vue calendrier

---

**Guide créé le 12 janvier 2026** 🔄

**Statut Dashboard :** ✅ TERMINÉ - Utilise maintenant les vraies données XML !

**Prochaines étapes :** Modifier les autres pages (Appointments, Users, Patients, Reports)
