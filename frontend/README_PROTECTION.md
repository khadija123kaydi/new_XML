# 🔒 Système de Protection & Authentification - Medical Appointments

## 📋 Vue d'ensemble

Ce système fournit une protection complète au niveau des pages et des composants avec gestion des rôles et permissions.

---

## 🏗️ Architecture

```
frontend/
├── contexts/
│   └── AuthContext.js                  # Contexte d'authentification global
├── hooks/
│   └── useRequireAuth.js               # Hook de protection des pages
├── components/common/
│   ├── ProtectedRoute.jsx              # Protection de sections
│   └── RoleBasedComponent.jsx          # Affichage conditionnel
├── app/
│   ├── login/page.js                   # Page de connexion
│   ├── unauthorized/page.js            # Page 403
│   └── dashboard/
│       ├── layout.js                   # Layout avec sidebar
│       ├── page.js                     # Dashboard principal
│       └── example-protected-page.js   # Exemples d'utilisation
└── utils/
    └── api.js                          # Client Axios avec JWT
```

---

## 🔑 Concepts clés

### 1. AuthContext
**Fichier :** `contexts/AuthContext.js`

Fournit :
- État utilisateur global (`user`, `loading`, `error`)
- Fonctions d'authentification (`login`, `logout`, `refreshUser`)
- Vérifications de permissions (`hasRole`, `hasPermission`, `isOwner`)

**Utilisation :**
```javascript
import { useAuth } from '../contexts/AuthContext';

const { user, login, logout, hasRole, hasPermission } = useAuth();
```

### 2. useRequireAuth Hook
**Fichier :** `hooks/useRequireAuth.js`

Protège les pages entières avec redirection automatique.

**Utilisation :**
```javascript
import { useRequireAuth } from '../hooks/useRequireAuth';

function AdminPage() {
  const { user, loading } = useRequireAuth(['admin', 'secretaire']);
  // ...
}
```

**Comportement :**
- Non authentifié → Redirect `/login`
- Rôle insuffisant → Redirect `/unauthorized`

### 3. ProtectedRoute Component
**Fichier :** `components/common/ProtectedRoute.jsx`

Protège des sections de page avec affichage conditionnel.

**Props :**
- `requiredRoles` : Array de rôles autorisés
- `requiredPermission` : Permission requise (format: "resource:action")
- `fallback` : Contenu alternatif si non autorisé
- `children` : Contenu protégé

**Utilisation :**
```jsx
<ProtectedRoute requiredRoles={['admin']}>
  <DeleteButton />
</ProtectedRoute>
```

### 4. RoleBasedComponent
**Fichier :** `components/common/RoleBasedComponent.jsx`

Affiche du contenu selon le rôle de l'utilisateur.

**Helpers fournis :**
- `<AdminOnly>` - Seulement administrateurs
- `<MedecinOnly>` - Seulement médecins
- `<SecretaireOnly>` - Seulement secrétaires
- `<PatientOnly>` - Seulement patients
- `<StaffOnly>` - Personnel (admin, médecin, secrétaire)

**Utilisation :**
```jsx
import { AdminOnly, StaffOnly } from '../components/common/RoleBasedComponent';

<AdminOnly>
  <AdminPanel />
</AdminOnly>

<StaffOnly>
  <StaffTools />
</StaffOnly>
```

---

## 🎭 Rôles et Permissions

### Rôles disponibles :
1. **admin** - Accès complet
2. **medecin** - Gestion patients et RDV
3. **secretaire** - Support administratif
4. **patient** - Accès limité

### Permissions par rôle :

| Resource | Action | Admin | Médecin | Secrétaire | Patient |
|----------|--------|-------|---------|------------|---------|
| appointments | create | ✅ | ✅ | ✅ | ✅ |
| appointments | read | ✅ | ✅ | ✅ | ✅ |
| appointments | update | ✅ | ✅ | ✅ | ❌ |
| appointments | delete | ✅ | ❌ | ✅ | ❌ |
| patients | create | ✅ | ❌ | ✅ | ❌ |
| patients | read | ✅ | ✅ | ✅ | ❌ |
| patients | update | ✅ | ✅ | ✅ | ❌ |
| patients | delete | ✅ | ❌ | ✅ | ❌ |
| users | create | ✅ | ❌ | ❌ | ❌ |
| users | read | ✅ | ❌ | ❌ | ❌ |
| users | update | ✅ | ❌ | ❌ | ❌ |
| users | delete | ✅ | ❌ | ❌ | ❌ |

---

## 💡 Exemples pratiques

### Exemple 1 : Page protégée complète

```javascript
'use client';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import Header from '../../components/common/Header';

export default function UsersPage() {
  // Seuls les admins peuvent accéder
  const { user, loading } = useRequireAuth(['admin']);

  if (loading) return <div>Chargement...</div>;

  return (
    <div>
      <Header title="Gestion des utilisateurs" />
      {/* Contenu de la page */}
    </div>
  );
}
```

### Exemple 2 : Dashboard personnalisé

```javascript
import { AdminOnly, MedecinOnly, PatientOnly } from '../../components/common/RoleBasedComponent';

export default function Dashboard() {
  return (
    <div>
      <h1>Dashboard</h1>

      {/* Tous les utilisateurs */}
      <StatsCard title="Mes RDV" />

      {/* Admin seulement */}
      <AdminOnly>
        <UsersManagementCard />
      </AdminOnly>

      {/* Médecin seulement */}
      <MedecinOnly>
        <MyScheduleCard />
      </MedecinOnly>

      {/* Patient seulement */}
      <PatientOnly>
        <BookAppointmentCard />
      </PatientOnly>
    </div>
  );
}
```

### Exemple 3 : Boutons d'action

```javascript
import ProtectedRoute from '../../components/common/ProtectedRoute';

function AppointmentCard({ appointment }) {
  return (
    <div className="card">
      <h3>{appointment.patient}</h3>
      
      <div className="actions">
        {/* Voir - Tous */}
        <button>Voir</button>

        {/* Modifier - Admin/Secrétaire */}
        <ProtectedRoute requiredRoles={['admin', 'secretaire']}>
          <button>Modifier</button>
        </ProtectedRoute>

        {/* Supprimer - Admin seulement */}
        <ProtectedRoute requiredRoles={['admin']}>
          <button>Supprimer</button>
        </ProtectedRoute>
      </div>
    </div>
  );
}
```

### Exemple 4 : Menu de navigation filtré

```javascript
import { useAuth } from '../../contexts/AuthContext';

const navItems = [
  { name: 'Dashboard', href: '/dashboard', roles: ['all'] },
  { name: 'RDV', href: '/appointments', roles: ['all'] },
  { name: 'Patients', href: '/patients', roles: ['admin', 'medecin', 'secretaire'] },
  { name: 'Utilisateurs', href: '/users', roles: ['admin'] },
];

function Sidebar() {
  const { hasRole } = useAuth();

  const visibleItems = navItems.filter(item => 
    item.roles.includes('all') || item.roles.some(role => hasRole(role))
  );

  return (
    <nav>
      {visibleItems.map(item => (
        <a key={item.href} href={item.href}>{item.name}</a>
      ))}
    </nav>
  );
}
```

### Exemple 5 : Vérification de permission

```javascript
import { useAuth } from '../../contexts/AuthContext';

function AppointmentActions({ appointment }) {
  const { hasPermission, isOwner } = useAuth();

  const canEdit = hasPermission('appointments', 'update');
  const canDelete = hasPermission('appointments', 'delete') || isOwner(appointment.userId);

  return (
    <div>
      {canEdit && <button>Modifier</button>}
      {canDelete && <button>Supprimer</button>}
    </div>
  );
}
```

---

## 🧪 Tests

### Comptes de test

```javascript
// Admin
email: admin@medical.ma
password: Admin@2025!

// Médecin
email: dr.alami@medical.ma
password: Medecin@2025!

// Secrétaire
email: fatima.chaoui@medical.ma
password: Secretaire@2025!

// Patient
email: ahmed.ouahlim@gmail.com
password: Patient@2025!
```

### Scénarios de test

1. **Test d'accès non authentifié**
   - Accédez à `/dashboard` sans être connecté
   - ✅ Devrait rediriger vers `/login`

2. **Test de rôle insuffisant**
   - Connectez-vous en tant que Patient
   - Accédez à `/users` (réservé aux admins)
   - ✅ Devrait rediriger vers `/unauthorized`

3. **Test d'affichage conditionnel**
   - Connectez-vous en tant qu'Admin
   - Accédez à `/dashboard/example-protected-page`
   - ✅ Devrait voir toutes les sections

4. **Test de permissions**
   - Connectez-vous en tant que Médecin
   - Essayez de supprimer un rendez-vous
   - ✅ Bouton de suppression ne devrait pas être visible

---

## 🚨 Sécurité - Best Practices

### ✅ À FAIRE

1. **Toujours protéger les pages sensibles**
```javascript
const { user } = useRequireAuth(['admin']);
```

2. **Utiliser les composants de protection**
```jsx
<ProtectedRoute requiredRoles={['admin']}>
  <SensitiveContent />
</ProtectedRoute>
```

3. **Vérifier les permissions côté backend aussi**
```javascript
// Backend
router.delete('/appointments/:id', authMiddleware, authorize(['admin']), ...);
```

4. **Ne jamais exposer de données sensibles**
```javascript
// ❌ Mauvais
if (user.role === 'admin') {
  return <div>{secretData}</div>;
}

// ✅ Bon
<AdminOnly>
  <SecureComponent />
</AdminOnly>
```

### ❌ À ÉVITER

1. **Ne PAS se fier uniquement au frontend**
```javascript
// ❌ La sécurité frontend peut être contournée
if (user.role === 'admin') {
  deleteUser(id); // Dangereux !
}
```

2. **Ne PAS hardcoder les rôles partout**
```javascript
// ❌ Difficile à maintenir
{user.role === 'admin' || user.role === 'secretaire' ? <Button /> : null}

// ✅ Utiliser les helpers
<RoleBasedComponent roles={['admin', 'secretaire']}>
  <Button />
</RoleBasedComponent>
```

3. **Ne PAS oublier les loading states**
```javascript
// ❌ Flashe du contenu non autorisé
const { user } = useAuth();
return user.role === 'admin' ? <AdminPanel /> : null;

// ✅ Gérer le loading
const { user, loading } = useAuth();
if (loading) return <Spinner />;
return user.role === 'admin' ? <AdminPanel /> : null;
```

---

## 📚 Ressources supplémentaires

- **Documentation détaillée :** `PROTECTION_USAGE_EXAMPLES.md`
- **Guide complet :** `PROTECTION_SYSTEM_COMPLETE.md`
- **Page d'exemples :** `/dashboard/example-protected-page`

---

## 🎯 Checklist de déploiement

Avant de mettre en production :

- [ ] Toutes les pages admin utilisent `useRequireAuth(['admin'])`
- [ ] Les actions sensibles sont protégées par `<ProtectedRoute>`
- [ ] Les API vérifient les permissions côté backend
- [ ] Les tokens JWT sont stockés de manière sécurisée
- [ ] Le HTTPS est activé en production
- [ ] Les variables d'environnement sont configurées
- [ ] Les tests de sécurité sont passés avec tous les rôles
- [ ] La page `/unauthorized` est fonctionnelle
- [ ] Le refresh token est implémenté (si nécessaire)
- [ ] Les logs d'authentification sont configurés

---

**Système de protection créé le 12 janvier 2026** 🔒✨

**Version :** 1.0.0  
**Auteur :** Medical Appointments Team  
**Licence :** MIT
