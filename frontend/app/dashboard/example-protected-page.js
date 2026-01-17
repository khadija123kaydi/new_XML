/**
 * ============================================
 * EXEMPLE - PAGE PROTÉGÉE
 * ============================================
 * 
 * Cet exemple montre comment utiliser les composants de protection
 * NE PAS UTILISER EN PRODUCTION - EXEMPLE UNIQUEMENT
 */

'use client';

import { useState } from 'react';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import { useTranslation } from '../../hooks/useTranslation';
import Header from '../../components/common/Header';
import Button from '../../components/common/Button';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import RoleBasedComponent, { 
  AdminOnly, 
  StaffOnly, 
  PatientOnly,
  MedecinOnly,
  SecretaireOnly
} from '../../components/common/RoleBasedComponent';

export default function ExampleProtectedPage() {
  // ✅ EXEMPLE 1: Protéger toute la page - seuls admin et secretaire peuvent accéder
  const { user, loading } = useRequireAuth(['admin', 'secretaire']);
  const { t } = useTranslation();
  const [count, setCount] = useState(0);

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div>
      <Header 
        title="Exemple de Page Protégée" 
        subtitle={`Connecté en tant que ${user?.prenom} ${user?.nom} (${user?.role})`}
      />

      <div className="p-6 space-y-8">
        {/* ✅ EXEMPLE 2: Section visible seulement pour les admins */}
        <AdminOnly>
          <div className="bg-red-50 border border-red-200 rounded-lg p-6">
            <h2 className="text-xl font-bold text-red-900 mb-4">🔒 Admin Only</h2>
            <p className="text-red-700">Cette section est visible UNIQUEMENT pour les administrateurs.</p>
            <Button variant="danger" className="mt-4">
              Supprimer tous les utilisateurs
            </Button>
          </div>
        </AdminOnly>

        {/* ✅ EXEMPLE 3: Section visible pour le staff (admin + médecin + secrétaire) */}
        <StaffOnly>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
            <h2 className="text-xl font-bold text-blue-900 mb-4">👔 Staff Only</h2>
            <p className="text-blue-700">Cette section est visible pour tout le personnel (admin, médecin, secrétaire).</p>
            <div className="grid grid-cols-3 gap-4 mt-4">
              <Button variant="primary">Gérer RDV</Button>
              <Button variant="primary">Voir Patients</Button>
              <Button variant="primary">Rapports</Button>
            </div>
          </div>
        </StaffOnly>

        {/* ✅ EXEMPLE 4: Section visible seulement pour les patients */}
        <PatientOnly>
          <div className="bg-green-50 border border-green-200 rounded-lg p-6">
            <h2 className="text-xl font-bold text-green-900 mb-4">🧑‍🤝‍🧑 Patient Only</h2>
            <p className="text-green-700">Cette section est visible UNIQUEMENT pour les patients.</p>
            <Button variant="success" className="mt-4">
              Prendre un rendez-vous
            </Button>
          </div>
        </PatientOnly>

        {/* ✅ EXEMPLE 5: Section avec fallback personnalisé */}
        <RoleBasedComponent 
          roles={['medecin']}
          fallback={
            <div className="bg-gray-100 border border-gray-300 rounded-lg p-6 text-center">
              <p className="text-gray-600">⚠️ Vous n'êtes pas médecin. Accès refusé.</p>
            </div>
          }
        >
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-6">
            <h2 className="text-xl font-bold text-purple-900 mb-4">🩺 Médecin Only</h2>
            <p className="text-purple-700">Planning des consultations d'aujourd'hui.</p>
          </div>
        </RoleBasedComponent>

        {/* ✅ EXEMPLE 6: Bouton protégé avec ProtectedRoute */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Boutons avec permissions</h2>
          
          <div className="flex flex-wrap gap-3">
            {/* Visible pour tous */}
            <Button variant="outline">Visible pour tous</Button>

            {/* Visible seulement pour admin */}
            <ProtectedRoute requiredRoles={['admin']}>
              <Button variant="danger">Supprimer (Admin only)</Button>
            </ProtectedRoute>

            {/* Visible pour admin OU secrétaire */}
            <ProtectedRoute requiredRoles={['admin', 'secretaire']}>
              <Button variant="primary">Créer RDV (Admin/Sec)</Button>
            </ProtectedRoute>

            {/* Avec permission spécifique */}
            <ProtectedRoute requiredPermission="appointments:delete">
              <Button variant="warning">Delete Appointment</Button>
            </ProtectedRoute>
          </div>
        </div>

        {/* ✅ EXEMPLE 7: Contenu conditionnel complexe */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Statistiques selon rôle</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Tous les utilisateurs voient ceci */}
            <div className="bg-gray-50 p-4 rounded">
              <p className="text-2xl font-bold">{count}</p>
              <p className="text-sm text-gray-600">Mes rendez-vous</p>
            </div>

            {/* Seulement staff */}
            <StaffOnly>
              <div className="bg-blue-50 p-4 rounded">
                <p className="text-2xl font-bold">152</p>
                <p className="text-sm text-gray-600">Total patients</p>
              </div>
            </StaffOnly>

            {/* Seulement admin */}
            <AdminOnly>
              <div className="bg-red-50 p-4 rounded">
                <p className="text-2xl font-bold">24</p>
                <p className="text-sm text-gray-600">Utilisateurs actifs</p>
              </div>
            </AdminOnly>

            {/* Seulement médecins */}
            <MedecinOnly>
              <div className="bg-purple-50 p-4 rounded">
                <p className="text-2xl font-bold">8</p>
                <p className="text-sm text-gray-600">Consultations aujourd'hui</p>
              </div>
            </MedecinOnly>
          </div>
        </div>

        {/* ✅ EXEMPLE 8: Actions protégées */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Actions interactives</h2>
          
          <div className="space-y-4">
            {/* Compteur accessible à tous */}
            <div className="flex items-center gap-4">
              <Button onClick={() => setCount(count + 1)}>
                Incrémenter ({count})
              </Button>
              <Button onClick={() => setCount(0)} variant="outline">
                Reset
              </Button>
            </div>

            {/* Action admin only */}
            <ProtectedRoute 
              requiredRoles={['admin']}
              fallback={
                <p className="text-gray-500 italic">
                  ⚠️ Vous devez être admin pour voir cette action
                </p>
              }
            >
              <Button variant="danger" onClick={() => alert('Action admin!')}>
                🔒 Action Admin Dangereuse
              </Button>
            </ProtectedRoute>
          </div>
        </div>

        {/* ✅ EXEMPLE 9: Navigation conditionnelle */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Navigation selon rôle</h2>
          
          <nav className="flex flex-col gap-2">
            {/* Tous */}
            <a href="/dashboard" className="text-blue-600 hover:underline">📊 Dashboard</a>
            <a href="/appointments" className="text-blue-600 hover:underline">📅 Mes RDV</a>

            {/* Staff only */}
            <RoleBasedComponent roles={['admin', 'medecin', 'secretaire']}>
              <a href="/patients" className="text-blue-600 hover:underline">👥 Patients</a>
            </RoleBasedComponent>

            {/* Admin only */}
            <AdminOnly>
              <a href="/users" className="text-blue-600 hover:underline">🔒 Utilisateurs</a>
              <a href="/settings" className="text-blue-600 hover:underline">⚙️ Paramètres</a>
            </AdminOnly>
          </nav>
        </div>

        {/* Info utilisateur */}
        <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg p-6">
          <h3 className="text-xl font-bold mb-2">Informations utilisateur</h3>
          <p><strong>Nom :</strong> {user?.prenom} {user?.nom}</p>
          <p><strong>Email :</strong> {user?.email}</p>
          <p><strong>Rôle :</strong> <span className="uppercase font-bold">{user?.role}</span></p>
          <p className="mt-4 text-sm opacity-90">
            Cette page utilise <code>useRequireAuth(['admin', 'secretaire'])</code>
          </p>
        </div>
      </div>
    </div>
  );
}
