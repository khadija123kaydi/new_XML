/**
 * ============================================
 * USE REQUIRE AUTH HOOK
 * ============================================
 * 
 * Hook pour protéger les routes et vérifier les permissions
 */

'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../contexts/AuthContext';

/**
 * Hook to require authentication and optionally check roles
 * 
 * @param {Array} requiredRoles - Array of required roles (optional)
 * @returns {Object} { user, loading }
 * 
 * @example
 * // Require auth only
 * const { user, loading } = useRequireAuth();
 * 
 * @example
 * // Require specific roles
 * const { user, loading } = useRequireAuth(['admin', 'secretaire']);
 */
export function useRequireAuth(requiredRoles = []) {
  const { user, loading, hasRole } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // Wait for auth check to complete
    if (loading) return;

    // Not authenticated - redirect to login
    if (!user) {
      router.push('/login');
      return;
    }

    // Check if role is required
    if (requiredRoles.length > 0) {
      const hasRequiredRole = requiredRoles.some(role => 
        hasRole(role)
      );

      if (!hasRequiredRole) {
        router.push('/unauthorized');
      }
    }
  }, [user, loading, requiredRoles, router, hasRole]);

  return { user, loading };
}
