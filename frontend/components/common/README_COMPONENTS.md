# 📦 Composants Communs Réutilisables

Documentation complète des composants UI réutilisables pour l'application Medical Appointments.

---

## 📋 Liste des composants

1. [Card](#card) - Cartes avec header et actions
2. [Modal](#modal) - Fenêtres modales avec overlay
3. [Button](#button) - Boutons avec variants et états
4. [Input](#input) - Champs de saisie avec validation
5. [Select](#select) - Menus déroulants personnalisés
6. [Badge](#badge) - Labels et statuts
7. [Toast](#toast) - Notifications temporaires

---

## Card

### Description
Composant carte pour afficher du contenu dans un conteneur stylé.

### Props
- `title` (string, optionnel) - Titre de la carte
- `children` (ReactNode, requis) - Contenu de la carte
- `actions` (ReactNode, optionnel) - Boutons d'action
- `className` (string, optionnel) - Classes CSS supplémentaires
- `variant` ('default' | 'bordered' | 'elevated') - Style de la carte
- `hoverable` (boolean) - Effet hover avec élévation

### Exemples

```jsx
import Card, { SimpleCard, StatCard } from '../components/common/Card';

// Card avec titre et actions
<Card 
  title="Utilisateurs"
  actions={<Button>Nouveau</Button>}
>
  <p>Liste des utilisateurs...</p>
</Card>

// Simple Card
<SimpleCard>
  <h3>Titre</h3>
  <p>Contenu simple</p>
</SimpleCard>

// Stat Card pour statistiques
<StatCard
  title="Total Patients"
  value={152}
  icon="👥"
  color="blue"
  trend={12}
/>
```

---

## Modal

### Description
Fenêtre modale avec overlay, animations et gestion du clavier (ESC).

### Props
- `isOpen` (boolean, requis) - État d'ouverture
- `onClose` (function, requis) - Fonction de fermeture
- `title` (string, optionnel) - Titre du modal
- `children` (ReactNode, requis) - Contenu
- `size` ('sm' | 'md' | 'lg' | 'xl' | 'full') - Taille
- `closeOnOverlay` (boolean) - Fermer au clic sur overlay (défaut: true)
- `showCloseButton` (boolean) - Afficher bouton X (défaut: true)
- `footer` (ReactNode, optionnel) - Footer avec boutons

### Exemples

```jsx
import Modal, { ConfirmModal } from '../components/common/Modal';
import { useState } from 'react';

function MyComponent() {
  const [isOpen, setIsOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  return (
    <>
      {/* Modal standard */}
      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Nouveau rendez-vous"
        size="lg"
        footer={
          <div className="flex gap-2">
            <Button onClick={() => setIsOpen(false)}>Annuler</Button>
            <Button variant="primary">Confirmer</Button>
          </div>
        }
      >
        <form>
          {/* Formulaire */}
        </form>
      </Modal>

      {/* Confirm Modal */}
      <ConfirmModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleDelete}
        title="Confirmer la suppression"
        message="Êtes-vous sûr de vouloir supprimer cet élément ?"
        variant="danger"
        confirmText="Supprimer"
        cancelText="Annuler"
      />
    </>
  );
}
```

---

## Button

### Description
Composant bouton avec variants, tailles, état de chargement et support d'icônes.

### Props
- `children` (ReactNode, requis) - Texte du bouton
- `variant` ('primary' | 'secondary' | 'danger' | 'success' | 'warning' | 'outline' | 'ghost') - Style
- `size` ('sm' | 'md' | 'lg') - Taille
- `loading` (boolean) - État de chargement
- `disabled` (boolean) - État désactivé
- `icon` (ReactNode) - Icône
- `iconPosition` ('left' | 'right') - Position de l'icône
- `fullWidth` (boolean) - Largeur complète
- `type` ('button' | 'submit' | 'reset') - Type HTML

### Exemples

```jsx
import Button, { IconButton } from '../components/common/Button';

// Boutons variants
<Button variant="primary">Enregistrer</Button>
<Button variant="danger">Supprimer</Button>
<Button variant="outline">Annuler</Button>

// Bouton avec icône
<Button 
  variant="primary" 
  icon={<PlusIcon className="h-5 w-5" />}
>
  Nouveau
</Button>

// Bouton avec chargement
<Button variant="primary" loading={isLoading}>
  Enregistrer
</Button>

// Icon Button
<IconButton 
  variant="ghost" 
  ariaLabel="Fermer"
>
  <XIcon className="h-5 w-5" />
</IconButton>

// Bouton pleine largeur
<Button variant="primary" fullWidth>
  Continuer
</Button>
```

---

## Input

### Description
Champ de saisie avec label, gestion d'erreurs et styles de focus.

### Props
- `label` (string, optionnel) - Label du champ
- `error` (string, optionnel) - Message d'erreur
- `type` (string) - Type d'input (text, email, password, number, date, textarea)
- `placeholder` (string) - Placeholder
- `required` (boolean) - Champ requis
- `disabled` (boolean) - Champ désactivé
- `icon` (ReactNode) - Icône à gauche
- `helperText` (string) - Texte d'aide
- `rows` (number) - Nombre de lignes pour textarea

### Exemples

```jsx
import Input from '../components/common/Input';

// Input simple
<Input
  label="Email"
  type="email"
  placeholder="email@example.com"
  required
/>

// Input avec erreur
<Input
  label="Nom"
  type="text"
  value={name}
  onChange={(e) => setName(e.target.value)}
  error={errors.name}
/>

// Input avec icône
<Input
  label="Rechercher"
  type="text"
  icon={<SearchIcon className="h-5 w-5" />}
  placeholder="Rechercher un patient..."
/>

// Textarea
<Input
  label="Notes"
  type="textarea"
  rows={4}
  helperText="Ajoutez vos observations"
/>

// Input date
<Input
  label="Date de naissance"
  type="date"
  required
/>
```

---

## Select

### Description
Menu déroulant personnalisé avec label et gestion d'erreurs.

### Props
- `label` (string, optionnel) - Label du select
- `options` (array, requis) - Options { value, label, disabled }
- `value` (string|number) - Valeur sélectionnée
- `onChange` (function) - Gestionnaire de changement
- `error` (string, optionnel) - Message d'erreur
- `required` (boolean) - Champ requis
- `disabled` (boolean) - Champ désactivé
- `placeholder` (string) - Texte placeholder
- `helperText` (string) - Texte d'aide

### Exemples

```jsx
import Select from '../components/common/Select';

// Select simple
<Select
  label="Statut"
  options={[
    { value: 'confirme', label: 'Confirmé' },
    { value: 'en_attente', label: 'En attente' },
    { value: 'annule', label: 'Annulé' },
  ]}
  value={status}
  onChange={(e) => setStatus(e.target.value)}
/>

// Select avec erreur
<Select
  label="Médecin"
  options={doctors.map(d => ({
    value: d.id,
    label: `Dr. ${d.nom}`,
  }))}
  value={selectedDoctor}
  onChange={(e) => setSelectedDoctor(e.target.value)}
  error={errors.doctor}
  required
/>

// Select avec option disabled
<Select
  label="Type"
  options={[
    { value: '1', label: 'Option 1' },
    { value: '2', label: 'Option 2 (indisponible)', disabled: true },
    { value: '3', label: 'Option 3' },
  ]}
  value={type}
  onChange={handleChange}
/>
```

---

## Badge

### Description
Labels et badges pour afficher des statuts et informations.

### Props
- `children` (ReactNode, requis) - Contenu du badge
- `variant` ('success' | 'warning' | 'danger' | 'info' | 'primary' | 'secondary') - Couleur
- `size` ('sm' | 'md' | 'lg') - Taille
- `rounded` (boolean) - Badge arrondi (pill)
- `icon` (ReactNode) - Icône

### Exemples

```jsx
import Badge, { StatusBadge, CountBadge } from '../components/common/Badge';

// Badges de base
<Badge variant="success">Actif</Badge>
<Badge variant="warning">En attente</Badge>
<Badge variant="danger">Urgent</Badge>

// Badge avec icône
<Badge variant="info" icon={<CheckIcon />}>
  Vérifié
</Badge>

// Status Badge (prédéfini)
<StatusBadge status="confirme" />
<StatusBadge status="en_attente" />
<StatusBadge status="annule" />

// Count Badge (pour notifications)
<div className="relative">
  <BellIcon />
  <CountBadge count={5} />
</div>

// Badge plus grand
<Badge variant="success" size="lg">
  Important
</Badge>
```

---

## Toast

### Description
Système de notifications temporaires avec auto-dismiss.

### Setup
Envelopper votre app avec `ToastProvider` :

```jsx
import { ToastProvider } from '../components/common/Toast';

function App() {
  return (
    <ToastProvider>
      {/* Votre app */}
    </ToastProvider>
  );
}
```

### Hook useToast()
Retourne des fonctions pour afficher des toasts :
- `toast.success(message, duration?)` - Toast de succès
- `toast.error(message, duration?)` - Toast d'erreur
- `toast.warning(message, duration?)` - Toast d'avertissement
- `toast.info(message, duration?)` - Toast d'information

### Exemples

```jsx
import { useToast } from '../components/common/Toast';

function MyComponent() {
  const toast = useToast();

  const handleSave = async () => {
    try {
      await saveData();
      toast.success('Données enregistrées avec succès !');
    } catch (error) {
      toast.error('Erreur lors de l\'enregistrement');
    }
  };

  const handleWarning = () => {
    toast.warning('Attention : cette action est irréversible', 5000);
  };

  const handleInfo = () => {
    toast.info('Nouveau message reçu');
  };

  return (
    <div>
      <Button onClick={handleSave}>Enregistrer</Button>
      <Button onClick={handleWarning}>Avertir</Button>
    </div>
  );
}
```

---

## 🎨 Guide de style

### Couleurs principales

```javascript
// Variants disponibles
primary: bleu (#3B82F6)
secondary: gris (#6B7280)
success: vert (#10B981)
warning: jaune/orange (#F59E0B)
danger: rouge (#EF4444)
info: bleu clair (#3B82F6)
```

### Tailles

```javascript
// Tailles disponibles
sm: petit (idéal pour badges, petits boutons)
md: moyen (taille par défaut)
lg: grand (pour les actions principales)
```

### Accessibilité

Tous les composants incluent :
- ✅ Labels ARIA appropriés
- ✅ Support clavier complet
- ✅ Messages d'erreur associés (aria-describedby)
- ✅ États focus visibles
- ✅ Roles ARIA (dialog, alert, etc.)

---

## 📦 Installation PropTypes

Si PropTypes n'est pas installé :

```bash
npm install prop-types
```

---

## 🚀 Utilisation complète - Exemple

```jsx
'use client';

import { useState } from 'react';
import Card from '../components/common/Card';
import Modal from '../components/common/Modal';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import Badge from '../components/common/Badge';
import { useToast } from '../components/common/Toast';

export default function ExamplePage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', status: '' });
  const [errors, setErrors] = useState({});
  const toast = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    const newErrors = {};
    if (!formData.name) newErrors.name = 'Le nom est requis';
    if (!formData.status) newErrors.status = 'Le statut est requis';
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // Enregistrement
    try {
      // await saveData(formData);
      toast.success('Enregistré avec succès !');
      setIsModalOpen(false);
    } catch (error) {
      toast.error('Erreur lors de l\'enregistrement');
    }
  };

  return (
    <div className="p-6">
      <Card
        title="Gestion des rendez-vous"
        actions={
          <Button 
            variant="primary" 
            onClick={() => setIsModalOpen(true)}
          >
            Nouveau
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <span>Statut :</span>
            <Badge variant="success">Confirmé</Badge>
          </div>
        </div>
      </Card>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Nouveau rendez-vous"
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Nom du patient"
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            error={errors.name}
            required
          />

          <Select
            label="Statut"
            options={[
              { value: 'confirme', label: 'Confirmé' },
              { value: 'en_attente', label: 'En attente' },
            ]}
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            error={errors.status}
            required
          />

          <div className="flex justify-end gap-2 mt-6">
            <Button 
              type="button" 
              variant="outline"
              onClick={() => setIsModalOpen(false)}
            >
              Annuler
            </Button>
            <Button type="submit" variant="primary">
              Enregistrer
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
```

---

**Documentation créée le 12 janvier 2026** 📦✨
