/**
 * ============================================
 * ROLE BASED COMPONENT
 * ============================================
 * 
 * Affiche du contenu selon le rôle utilisateur
 */

'use client';

import { useAuth } from '../../contexts/AuthContext';

/**
 * Component to render content based on user role
 * 
 * @param {Object} props
 * @param {Array} props.roles - Allowed roles
 * @param {ReactNode} props.children - Content to show if role matches
 * @param {ReactNode} props.fallback - Content to show if role doesn't match
 * @param {boolean} props.requireAll - Require all roles instead of any (default: false)
 * 
 * @example
 * <RoleBasedComponent roles={['admin']}>
 *   <AdminButton />
 * </RoleBasedComponent>
 * 
 * @example
 * <RoleBasedComponent 
 *   roles={['admin', 'secretaire']}
 *   fallback={<p>Access denied</p>}
 * >
 *   <ManageUsersPanel />
 * </RoleBasedComponent>
 */
export default function RoleBasedComponent({ 
  roles = [], 
  children, 
  fallback = null,
  requireAll = false 
}) {
  const { user, hasRole } = useAuth();

  // Not authenticated
  if (!user) {
    return fallback;
  }

  // No roles specified - show to all authenticated users
  if (roles.length === 0) {
    return <>{children}</>;
  }

  // Check roles
  let hasAccess = false;
  
  if (requireAll) {
    // Require ALL specified roles
    hasAccess = roles.every(role => hasRole(role));
  } else {
    // Require ANY of the specified roles
    hasAccess = roles.some(role => hasRole(role));
  }

  return hasAccess ? <>{children}</> : fallback;
}

/**
 * Helper components for common role checks
 */

export function AdminOnly({ children, fallback = null }) {
  return (
    <RoleBasedComponent roles={['admin']} fallback={fallback}>
      {children}
    </RoleBasedComponent>
  );
}

export function MedecinOnly({ children, fallback = null }) {
  return (
    <RoleBasedComponent roles={['medecin']} fallback={fallback}>
      {children}
    </RoleBasedComponent>
  );
}

export function SecretaireOnly({ children, fallback = null }) {
  return (
    <RoleBasedComponent roles={['secretaire']} fallback={fallback}>
      {children}
    </RoleBasedComponent>
  );
}

export function PatientOnly({ children, fallback = null }) {
  return (
    <RoleBasedComponent roles={['patient']} fallback={fallback}>
      {children}
    </RoleBasedComponent>
  );
}

export function StaffOnly({ children, fallback = null }) {
  return (
    <RoleBasedComponent roles={['admin', 'medecin', 'secretaire']} fallback={fallback}>
      {children}
    </RoleBasedComponent>
  );
}
