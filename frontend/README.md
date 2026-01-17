# Frontend - Application de Gestion de Rendez-vous Médicaux

Application Next.js 14 avec App Router pour la gestion de rendez-vous médicaux.

## 📁 Structure des Dossiers

```
frontend/
├── src/
│   ├── app/                    # App Router Next.js 14
│   │   ├── layout.tsx          # Layout principal
│   │   ├── page.tsx            # Page d'accueil
│   │   ├── login/              # Page de connexion
│   │   ├── register/           # Page d'inscription
│   │   ├── admin/              # Dashboard Admin
│   │   ├── medecin/            # Dashboard Médecin
│   │   ├── secretaire/         # Dashboard Secrétaire
│   │   └── patient/            # Dashboard Patient
│   │
│   ├── components/             # Composants React
│   │   ├── common/             # Composants partagés
│   │   │   ├── Navbar.tsx
│   │   │   ├── Footer.tsx
│   │   │   ├── Button.tsx
│   │   │   ├── Modal.tsx
│   │   │   └── LanguageSwitcher.tsx
│   │   │
│   │   ├── admin/              # Composants Admin
│   │   │   ├── UserManagement.tsx
│   │   │   ├── Statistics.tsx
│   │   │   └── Dashboard.tsx
│   │   │
│   │   ├── medecin/            # Composants Médecin
│   │   │   ├── Calendar.tsx
│   │   │   ├── AppointmentList.tsx
│   │   │   ├── ValidateAppointment.tsx
│   │   │   └── Availability.tsx
│   │   │
│   │   ├── secretaire/         # Composants Secrétaire
│   │   │   ├── AppointmentManager.tsx
│   │   │   ├── WaitingList.tsx
│   │   │   ├── ConfirmAppointment.tsx
│   │   │   └── LeaveManagement.tsx
│   │   │
│   │   └── patient/            # Composants Patient
│   │       ├── BookAppointment.tsx
│   │       ├── AppointmentHistory.tsx
│   │       ├── ModifyAppointment.tsx
│   │       ├── CancelAppointment.tsx
│   │       └── Notifications.tsx
│   │
│   ├── lib/                    # Bibliothèques et helpers
│   │   ├── api.ts              # Client API
│   │   ├── axios.ts            # Configuration Axios
│   │   └── utils.ts            # Fonctions utilitaires
│   │
│   ├── hooks/                  # Hooks personnalisés
│   │   ├── useAuth.ts          # Hook d'authentification
│   │   ├── useAppointments.ts  # Hook pour les rendez-vous
│   │   ├── useNotifications.ts # Hook pour les notifications
│   │   └── useLocale.ts        # Hook pour la langue
│   │
│   ├── contexts/               # Contexts React
│   │   ├── AuthContext.tsx     # Context d'authentification
│   │   ├── NotificationContext.tsx
│   │   └── LocaleContext.tsx
│   │
│   ├── types/                  # Types TypeScript
│   │   ├── user.ts
│   │   ├── appointment.ts
│   │   └── notification.ts
│   │
│   └── styles/                 # Styles globaux
│       └── globals.css
│
└── public/
    ├── locales/                # Traductions i18n
    │   ├── fr/
    │   │   └── common.json
    │   ├── ar/
    │   │   └── common.json
    │   └── en/
    │       └── common.json
    └── images/                 # Images et assets
```

## 🚀 Installation

```bash
npm install
```

## ⚙️ Configuration

Copier `.env.local.example` vers `.env.local` :

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_DEFAULT_LOCALE=fr
```

## 🏃 Lancement

```bash
# Mode développement
npm run dev

# Build production
npm run build
npm start
```

## 🎨 Technologies

- **Next.js 14** - Framework React avec App Router
- **TypeScript** - Typage statique
- **Tailwind CSS** - Framework CSS utility-first
- **next-intl** - Internationalisation (i18n)
- **axios** - Client HTTP
- **zustand** - Gestion d'état
- **react-hook-form** - Gestion des formulaires
- **date-fns** - Manipulation de dates
- **lucide-react** - Icônes

## 🌐 Multi-langue (i18n)

L'application supporte 3 langues :

### Français (fr)
```json
{
  "common": {
    "login": "Connexion",
    "register": "Inscription",
    "logout": "Déconnexion"
  }
}
```

### Arabe (ar)
```json
{
  "common": {
    "login": "تسجيل الدخول",
    "register": "التسجيل",
    "logout": "تسجيل الخروج"
  }
}
```

### Anglais (en)
```json
{
  "common": {
    "login": "Login",
    "register": "Register",
    "logout": "Logout"
  }
}
```

## 👤 Rôles et Routes

### Patient
- `/patient/dashboard` - Tableau de bord
- `/patient/book` - Prendre rendez-vous
- `/patient/appointments` - Mes rendez-vous
- `/patient/profile` - Mon profil

### Médecin
- `/medecin/dashboard` - Tableau de bord
- `/medecin/calendar` - Mon calendrier
- `/medecin/appointments` - Liste des rendez-vous
- `/medecin/availability` - Mes disponibilités

### Secrétaire
- `/secretaire/dashboard` - Tableau de bord
- `/secretaire/appointments` - Gestion des rendez-vous
- `/secretaire/waiting-list` - Liste d'attente
- `/secretaire/leaves` - Gestion des congés

### Administrateur
- `/admin/dashboard` - Tableau de bord
- `/admin/users` - Gestion des utilisateurs
- `/admin/statistics` - Statistiques

## 🎯 Fonctionnalités UI

### Composants Réutilisables
- Boutons avec variants (primary, secondary, danger)
- Modales responsive
- Formulaires avec validation
- Calendrier interactif
- Notifications toast
- Sélecteur de langue
- Support RTL pour l'arabe

### Thème
- Palette de couleurs médicale (bleu/vert)
- Mode responsive (mobile-first)
- Animations fluides
- Accessibilité (ARIA)

## 📱 Responsive Design

L'application est optimisée pour :
- 📱 Mobile (< 640px)
- 💻 Tablette (640px - 1024px)
- 🖥️ Desktop (> 1024px)

## 🔒 Sécurité

- Authentication JWT
- Protection des routes par rôle
- Validation côté client et serveur
- XSS protection
- CSRF protection

## 🧪 Tests

```bash
npm run lint
```

## 📦 Build et Déploiement

```bash
# Build optimisé
npm run build

# Lancement production
npm start
```
