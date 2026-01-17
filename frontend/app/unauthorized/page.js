/**
 * ============================================
 * UNAUTHORIZED PAGE (403)
 * ============================================
 * 
 * Page d'accès refusé élégante
 */

'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '../../contexts/AuthContext';
import Button from '../../components/common/Button';

export default function UnauthorizedPage() {
  const router = useRouter();
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-500 via-orange-500 to-yellow-500 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full">
        <div className="bg-white rounded-2xl shadow-2xl p-8 md:p-12 text-center animate-fadeIn">
          {/* Icon */}
          <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse">
            <span className="text-6xl">🚫</span>
          </div>

          {/* Error Code */}
          <h1 className="text-8xl font-bold text-gray-900 mb-4">403</h1>

          {/* Title */}
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Accès Refusé
          </h2>

          {/* Message */}
          <p className="text-lg text-gray-600 mb-8">
            Désolé, vous n'avez pas les permissions nécessaires pour accéder à cette page.
          </p>

          {/* User Info */}
          {user && (
            <div className="bg-gray-50 rounded-lg p-4 mb-8 inline-block">
              <p className="text-sm text-gray-600">
                Connecté en tant que : <strong>{user.prenom} {user.nom}</strong>
              </p>
              <p className="text-sm text-gray-500 capitalize">
                Rôle : {user.role}
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              variant="primary"
              onClick={() => router.push('/dashboard')}
              className="px-8 py-3"
              icon="🏠"
            >
              Retour au Dashboard
            </Button>

            <Button
              variant="outline"
              onClick={() => router.back()}
              className="px-8 py-3"
              icon="◀️"
            >
              Retour
            </Button>
          </div>

          {/* Help Text */}
          <div className="mt-8 pt-8 border-t border-gray-200">
            <p className="text-sm text-gray-500">
              Si vous pensez qu'il s'agit d'une erreur, contactez votre administrateur.
            </p>
          </div>
        </div>

        {/* Additional Info */}
        <div className="mt-6 text-center">
          <p className="text-white text-opacity-90 text-sm">
            © 2026 Medical Appointments System
          </p>
        </div>
      </div>
    </div>
  );
}
