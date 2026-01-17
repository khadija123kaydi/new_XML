/**
 * ============================================
 * PROTECTED ROUTE COMPONENT
 * ============================================
 * 
 * Wrapper pour protéger des sections de page
 */

'use client';

import { useAuth } from '../../contexts/AuthContext';

/**
 * Component to protect routes based on permissions or roles
 * 
 * @param {Object} props
 * @param {string} props.requiredPermission - Required permission (e.g., "appointments:create")
 * @param {Array} props.requiredRoles - Required roles
 * @param {ReactNode} props.children - Content to show if authorized
 * @param {ReactNode} props.fallback - Content to show if not authorized
 * 
 * @example
 * <ProtectedRoute requiredRoles={['admin', 'secretaire']}>
 *   <AdminPanel />
 * </ProtectedRoute>
 * 
 * @example
 * <ProtectedRoute 
 *   requiredPermission="appointments:create"
 *   fallback={<p>You cannot create appointments</p>}
 * >
 *   <CreateAppointmentButton />
 * </ProtectedRoute>
 */
export default function ProtectedRoute({ 
  requiredPermission, 
  requiredRoles = [], 
  children, 
  fallback = null 
}) {
  const { user, hasRole, hasPermission } = useAuth();

  // Not authenticated
  if (!user) {
    return fallback;
  }

  // Check roles
  if (requiredRoles.length > 0) {
    const hasRequiredRole = requiredRoles.some(role => hasRole(role));
    if (!hasRequiredRole) {
      return fallback;
    }
  }

  // Check permission
  if (requiredPermission) {
    const [resource, action] = requiredPermission.split(':');
    if (!hasPermission(resource, action)) {
      return fallback;
    }
  }

  // Authorized - render children
  return <>{children}</>;
}
