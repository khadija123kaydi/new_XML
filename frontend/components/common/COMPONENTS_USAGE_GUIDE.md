# 🎯 Guide d'Utilisation Rapide - Composants Communs

## 🚀 Import rapide

```javascript
// Import depuis l'index
import { 
  Card, 
  Modal, 
  Button, 
  Input, 
  Select, 
  Badge,
  useToast 
} from '../components/common';

// OU imports individuels
import Card from '../components/common/Card';
import Modal from '../components/common/Modal';
```

---

## 📝 Exemples par cas d'usage

### 1. Formulaire dans un Modal

```jsx
'use client';

import { useState } from 'react';
import { Modal, Button, Input, Select, useToast } from '../components/common';

export default function CreateUserForm() {
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', role: '' });
  const [errors, setErrors] = useState({});
  const toast = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      // await api.post('/users', form);
      toast.success('Utilisateur créé avec succès !');
      setIsOpen(false);
    } catch (error) {
      toast.error('Erreur lors de la création');
    }
  };

  return (
    <>
      <Button variant="primary" onClick={() => setIsOpen(true)}>
        Nouvel utilisateur
      </Button>

      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Créer un utilisateur"
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Nom complet"
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            error={errors.name}
            required
          />

          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            error={errors.email}
            required
          />

          <Select
            label="Rôle"
            options={[
              { value: 'admin', label: 'Administrateur' },
              { value: 'medecin', label: 'Médecin' },
              { value: 'secretaire', label: 'Secrétaire' },
              { value: 'patient', label: 'Patient' },
            ]}
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            error={errors.role}
            required
          />

          <div className="flex justify-end gap-2 mt-6">
            <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" variant="primary">
              Créer
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
```

### 2. Liste de cartes avec actions

```jsx
import { Card, Button, Badge, useToast } from '../components/common';

export default function UsersList({ users }) {
  const toast = useToast();

  const handleDelete = async (id) => {
    if (confirm('Confirmer la suppression ?')) {
      try {
        // await api.delete(`/users/${id}`);
        toast.success('Utilisateur supprimé');
      } catch (error) {
        toast.error('Erreur lors de la suppression');
      }
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {users.map(user => (
        <Card
          key={user.id}
          title={user.name}
          actions={
            <>
              <Button size="sm" variant="outline">Modifier</Button>
              <Button size="sm" variant="danger" onClick={() => handleDelete(user.id)}>
                Supprimer
              </Button>
            </>
          }
        >
          <div className="space-y-2">
            <p className="text-gray-600">{user.email}</p>
            <Badge variant="info">{user.role}</Badge>
          </div>
        </Card>
      ))}
    </div>
  );
}
```

### 3. Dashboard avec statistiques

```jsx
import { StatCard } from '../components/common';

export default function Dashboard() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <StatCard
        title="Total Patients"
        value={152}
        icon="👥"
        color="blue"
        trend={12}
      />

      <StatCard
        title="RDV Aujourd'hui"
        value={24}
        icon="📅"
        color="green"
        trend={8}
      />

      <StatCard
        title="En attente"
        value={7}
        icon="⏳"
        color="yellow"
        trend={-3}
      />

      <StatCard
        title="Médecins actifs"
        value={12}
        icon="👨‍⚕️"
        color="purple"
      />
    </div>
  );
}
```

### 4. Formulaire de recherche avancé

```jsx
import { Card, Input, Select, Button } from '../components/common';
import { useState } from 'react';

export default function SearchForm({ onSearch }) {
  const [filters, setFilters] = useState({
    name: '',
    status: '',
    dateFrom: '',
    dateTo: '',
  });

  const handleReset = () => {
    setFilters({ name: '', status: '', dateFrom: '', dateTo: '' });
  };

  return (
    <Card title="Recherche avancée">
      <form onSubmit={(e) => { e.preventDefault(); onSearch(filters); }}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Nom du patient"
            type="text"
            placeholder="Rechercher..."
            value={filters.name}
            onChange={(e) => setFilters({ ...filters, name: e.target.value })}
          />

          <Select
            label="Statut"
            options={[
              { value: '', label: 'Tous' },
              { value: 'confirme', label: 'Confirmé' },
              { value: 'en_attente', label: 'En attente' },
              { value: 'annule', label: 'Annulé' },
            ]}
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          />

          <Input
            label="Date début"
            type="date"
            value={filters.dateFrom}
            onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
          />

          <Input
            label="Date fin"
            type="date"
            value={filters.dateTo}
            onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
          />
        </div>

        <div className="flex gap-2 mt-6">
          <Button type="submit" variant="primary">
            Rechercher
          </Button>
          <Button type="button" variant="outline" onClick={handleReset}>
            Réinitialiser
          </Button>
        </div>
      </form>
    </Card>
  );
}
```

### 5. Page avec Toasts

```jsx
'use client';

import { Button, useToast } from '../components/common';

export default function ActionsPage() {
  const toast = useToast();

  const handleSave = async () => {
    try {
      // Simulation
      await new Promise(resolve => setTimeout(resolve, 1000));
      toast.success('Modifications enregistrées !');
    } catch (error) {
      toast.error('Erreur lors de l\'enregistrement');
    }
  };

  const handleWarning = () => {
    toast.warning('Cette action nécessite une confirmation', 5000);
  };

  const handleInfo = () => {
    toast.info('Nouvelle fonctionnalité disponible !');
  };

  return (
    <div className="space-y-4">
      <Button variant="success" onClick={handleSave}>
        Enregistrer
      </Button>
      <Button variant="warning" onClick={handleWarning}>
        Avertissement
      </Button>
      <Button variant="primary" onClick={handleInfo}>
        Info
      </Button>
    </div>
  );
}
```

### 6. Modal de confirmation

```jsx
import { useState } from 'react';
import { Button, ConfirmModal, useToast } from '../components/common';

export default function DeleteButton({ itemId, onDeleted }) {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const handleDelete = async () => {
    setLoading(true);
    try {
      // await api.delete(`/items/${itemId}`);
      toast.success('Élément supprimé');
      setIsConfirmOpen(false);
      onDeleted();
    } catch (error) {
      toast.error('Erreur lors de la suppression');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button variant="danger" onClick={() => setIsConfirmOpen(true)}>
        Supprimer
      </Button>

      <ConfirmModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleDelete}
        title="Confirmer la suppression"
        message="Cette action est irréversible. Voulez-vous continuer ?"
        variant="danger"
        confirmText="Supprimer"
        cancelText="Annuler"
        loading={loading}
      />
    </>
  );
}
```

---

## 🎨 Patterns communs

### Gestion d'état de formulaire

```javascript
const [form, setForm] = useState({ field1: '', field2: '' });
const [errors, setErrors] = useState({});

const handleChange = (e) => {
  const { name, value } = e.target;
  setForm(prev => ({ ...prev, [name]: value }));
  setErrors(prev => ({ ...prev, [name]: '' })); // Clear error
};
```

### Validation de formulaire

```javascript
const validate = () => {
  const newErrors = {};
  if (!form.email) newErrors.email = 'Email requis';
  if (!form.name) newErrors.name = 'Nom requis';
  setErrors(newErrors);
  return Object.keys(newErrors).length === 0;
};

const handleSubmit = async (e) => {
  e.preventDefault();
  if (!validate()) return;
  // Submit...
};
```

### Toggle Modal

```javascript
const [isModalOpen, setIsModalOpen] = useState(false);

// Open
<Button onClick={() => setIsModalOpen(true)}>Ouvrir</Button>

// Modal
<Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}>
  {/* Content */}
</Modal>
```

---

## ✅ Checklist d'intégration

Pour utiliser ces composants dans votre page :

- [ ] Importer les composants nécessaires
- [ ] Envelopper l'app avec `<ToastProvider>` (pour useToast)
- [ ] Utiliser `useState` pour les modals et formulaires
- [ ] Gérer les erreurs avec le prop `error`
- [ ] Afficher des toasts pour le feedback utilisateur
- [ ] Ajouter `required` sur les champs obligatoires
- [ ] Utiliser les variants appropriés pour les boutons
- [ ] Tester l'accessibilité (clavier, screen readers)

---

**Guide créé le 12 janvier 2026** 🎯✨
