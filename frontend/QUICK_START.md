# 🚀 Quick Start - Frontend

## 📦 Installation

```bash
cd frontend
npm install
```

## ⚙️ Configuration

```bash
# Copier les variables d'environnement
cp env.example .env.local

# Éditer .env.local
# NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

## 🏃 Démarrage

```bash
npm run dev
```

Application disponible sur: **http://localhost:3000**

---

## 📝 Fichiers à créer (dans l'ordre)

### 1️⃣ Auth (PRIORITÉ HAUTE)

#### `contexts/AuthContext.js`
Code complet dans: `FRONTEND_COMPLETE_GUIDE.md` lignes 50-150

#### `hooks/useRequireAuth.js`
Code complet dans: `FRONTEND_COMPLETE_GUIDE.md` lignes 152-170

#### `utils/api.js`
Code complet dans: `FRONTEND_COMPLETE_GUIDE.md` lignes 172-200

### 2️⃣ Layouts

#### `app/layout.js`
```javascript
import { Inter } from 'next/font/google';
import './globals.css';
import { I18nProvider } from '../hooks/useTranslation';
import { AuthProvider } from '../contexts/AuthContext';
import { Toaster } from 'react-hot-toast';

const inter = Inter({ subsets: ['latin'] });

export const metadata = {
  title: 'Medical Appointments',
  description: 'Système de gestion des rendez-vous médicaux',
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body className={inter.className}>
        <I18nProvider>
          <AuthProvider>
            {children}
            <Toaster position="top-right" />
          </AuthProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
```

#### `app/page.js`
```javascript
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../contexts/AuthContext';

export default function Home() {
  const { isAuthenticated, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (isAuthenticated) {
        router.push('/dashboard');
      } else {
        router.push('/login');
      }
    }
  }, [isAuthenticated, loading, router]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="spinner w-12 h-12" />
    </div>
  );
}
```

### 3️⃣ Composants de base

Créer dans `components/common/`:
- `Card.jsx`
- `Button.jsx`
- `Input.jsx`
- `Modal.jsx`
- `Select.jsx`
- `Badge.jsx`

**Code complet dans:** `FRONTEND_COMPLETE_GUIDE.md` section "Composants communs"

### 4️⃣ Login

#### `app/login/page.js`
**Code complet dans:** `FRONTEND_COMPLETE_GUIDE.md` section "Pages"

### 5️⃣ Dashboard

Créer:
- `components/common/Sidebar.jsx`
- `components/common/Header.jsx`
- `app/dashboard/layout.js`
- `app/dashboard/page.js`

**Code complet dans:** `FRONTEND_COMPLETE_GUIDE.md`

### 6️⃣ Pages additionnelles

- `app/appointments/page.js`
- `app/users/page.js`
- `app/profile/page.js`
- `app/unauthorized/page.js`

**Code complet dans:** `FRONTEND_COMPLETE_GUIDE.md`

---

## 🔐 Comptes de test

```
Admin:      admin@medical.ma / Admin@2025!
Médecin:    dr.alami@medical.ma / Medecin@2025!
Secrétaire: fatima.chaoui@medical.ma / Secretaire@2025!
Patient:    ahmed.ouahlim@gmail.com / Patient@2025!
```

---

## 📚 Documentation

- **Guide complet:** `FRONTEND_COMPLETE_GUIDE.md`
- **Plan d'action:** `../NEXT_STEPS.md`
- **Résumé projet:** `../PROJECT_COMPLETE_SUMMARY.md`

---

## ✅ Checklist

- [ ] Installer dépendances
- [ ] Configurer .env.local
- [ ] Créer AuthContext
- [ ] Créer useRequireAuth
- [ ] Créer api.js
- [ ] Créer layouts
- [ ] Créer composants de base
- [ ] Créer page login
- [ ] Tester login
- [ ] Créer dashboard
- [ ] Créer pages CRUD
- [ ] Tests finaux

---

**Temps estimé: 16-22 heures**

**Bon courage ! 🎉**
