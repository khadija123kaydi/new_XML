# 🔒 Guide d'utilisation - Protection des routes et composants

## ✅ Fichiers créés

1. **`hooks/useRequireAuth.js`** - Hook pour protéger les pages
2. **`app/unauthorized/page.js`** - Page 403 élégante
3. **`components/common/ProtectedRoute.jsx`** - Wrapper pour sections protégées
4. **`components/common/RoleBasedComponent.jsx`** - Affichage conditionnel par rôle

---

## 📚 Exemples d'utilisation

### 1. Protéger une page entière avec `useRequireAuth`

```javascript
'use client';

import { useRequireAuth } from '../../hooks/useRequireAuth';
import Header from '../../components/common/Header';

export default function AdminPage() {
  // Protéger la page - seuls admin et secretaire peuvent accéder
  const { user, loading } = useRequireAuth(['admin', 'secretaire']);

  if (loading) {
    return <div>Chargement...</div>;
  }

  return (
    <div>
      <Header title="Administration" />
      <p>Bienvenue {user.prenom} !</p>
    </div>
  );
}
```

### 2. Protéger une section avec `ProtectedRoute`

```javascript
import ProtectedRoute from '../../components/common/ProtectedRoute';
import Button from '../../components/common/Button';

export default function AppointmentsPage() {
  return (
    <div>
      <h1>Rendez-vous</h1>

      {/* Bouton visible seulement pour admin et secretaire */}
      <ProtectedRoute requiredRoles={['admin', 'secretaire']}>
        <Button onClick={createAppointment}>
          Nouveau RDV
        </Button>
      </ProtectedRoute>

      {/* Section visible seulement si permission "create" */}
      <ProtectedRoute 
        requiredPermission="appointments:create"
        fallback={<p>Vous ne pouvez pas créer de rendez-vous</p>}
      >
        <CreateAppointmentForm />
      </ProtectedRoute>
    </div>
  );
}
```

### 3. Affichage conditionnel par rôle avec `RoleBasedComponent`

```javascript
import RoleBasedComponent, { 
  AdminOnly, 
  StaffOnly, 
  PatientOnly 
} from '../../components/common/RoleBasedComponent';

export default function Dashboard() {
  return (
    <div>
      {/* Visible seulement pour les admins */}
      <AdminOnly>
        <AdminPanel />
      </AdminOnly>

      {/* Visible pour le staff (admin, medecin, secretaire) */}
      <StaffOnly>
        <StaffTools />
      </StaffOnly>

      {/* Visible seulement pour les patients */}
      <PatientOnly>
        <PatientWelcome />
      </PatientOnly>

      {/* Visible pour admin OU secretaire */}
      <RoleBasedComponent roles={['admin', 'secretaire']}>
        <ManageUsersButton />
      </RoleBasedComponent>

      {/* Avec fallback personnalisé */}
      <RoleBasedComponent 
        roles={['admin']}
        fallback={<p>Accès réservé aux administrateurs</p>}
      >
        <AdminSettings />
      </RoleBasedComponent>
    </div>
  );
}
```

### 4. Utiliser le contexte Auth directement

```javascript
'use client';

import { useAuth } from '../../contexts/AuthContext';

export default function MyComponent() {
  const { user, hasRole, hasPermission, canPerform } = useAuth();

  // Vérifier le rôle
  if (hasRole('admin')) {
    // Admin-specific code
  }

  // Vérifier une permission
  if (hasPermission('appointments', 'create')) {
    // Can create appointments
  }

  // Vérifier permission complète avec propriété
  if (canPerform('appointments', 'delete', appointment.userId)) {
    // Can delete this appointment
  }

  return (
    <div>
      <p>Connecté en tant que : {user?.prenom} {user?.nom}</p>
      <p>Rôle : {user?.role}</p>
    </div>
  );
}
```

### 5. Sidebar avec filtrage de navigation

```javascript
import { useAuth } from '../../contexts/AuthContext';

export default function Sidebar() {
  const { hasRole } = useAuth();

  const navItems = [
    { name: 'Dashboard', href: '/dashboard', roles: ['all'] },
    { name: 'Rendez-vous', href: '/appointments', roles: ['all'] },
    { name: 'Patients', href: '/patients', roles: ['admin', 'medecin', 'secretaire'] },
    { name: 'Utilisateurs', href: '/users', roles: ['admin'] },
    { name: 'Rapports', href: '/reports', roles: ['admin', 'medecin', 'secretaire'] },
  ];

  // Filter items by role
  const filteredItems = navItems.filter(item => 
    item.roles.includes('all') || item.roles.some(role => hasRole(role))
  );

  return (
    <nav>
      {filteredItems.map(item => (
        <a key={item.href} href={item.href}>{item.name}</a>
      ))}
    </nav>
  );
}
```

---

## 🎯 Matrice des permissions

| Rôle | Appointments | Users | Patients | Reports |
|------|--------------|-------|----------|---------|
| **Admin** | CRUD | CRUD | CRUD | CRUD |
| **Médecin** | CRU | - | RU | R |
| **Secrétaire** | CRUD | - | CRUD | R |
| **Patient** | CR | - | - | R |

**Légende:**
- **C** = Create (Créer)
- **R** = Read (Lire)
- **U** = Update (Modifier)
- **D** = Delete (Supprimer)

---

## 🔐 Flux d'authentification

```
1. User visite /dashboard
   ↓
2. useRequireAuth vérifie si authentifié
   ↓
3a. Non authentifié → Redirect /login
3b. Authentifié → Vérifie rôles
   ↓
4a. Rôle insuffisant → Redirect /unauthorized
4b. Rôle OK → Affiche la page
```

---

## 🚀 Best Practices

### ✅ À FAIRE

```javascript
// Protéger les pages sensibles
const { user } = useRequireAuth(['admin']);

// Utiliser ProtectedRoute pour les sections
<ProtectedRoute requiredRoles={['admin', 'secretaire']}>
  <AdminPanel />
</ProtectedRoute>

// Vérifier les permissions avant les actions
if (hasPermission('appointments', 'delete')) {
  await deleteAppointment(id);
}
```

### ❌ À ÉVITER

```javascript
// Ne PAS se fier uniquement au frontend
if (user.role === 'admin') {
  await deleteUser(id); // ❌ Vérifier aussi côté backend!
}

// Ne PAS exposer de données sensibles
<div>
  {user.role === 'admin' && <SecretData />} // ❌ Utiliser ProtectedRoute
</div>
```

---

## 📝 Checklist de sécurité

- [ ] Toutes les pages admin utilisent `useRequireAuth(['admin'])`
- [ ] Les boutons sensibles sont dans des `<ProtectedRoute>`
- [ ] Les API calls vérifient les permissions côté backend
- [ ] Les données sensibles ne sont pas exposées au frontend
- [ ] Les tokens sont stockés de manière sécurisée
- [ ] Le refresh token est implémenté (si nécessaire)

---

**Votre application est maintenant sécurisée avec un système de permissions complet !** 🔒✨
