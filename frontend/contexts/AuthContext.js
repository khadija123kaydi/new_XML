/**
 * ============================================
 * AUTH CONTEXT
 * ============================================
 * 
 * Gestion de l'authentification et des permissions
 */

'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import api from '../utils/api';

const AuthContext = createContext(undefined);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Check localStorage on mount
  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const savedUser = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
    
    if (token && savedUser) {
      try {
        setUser(JSON.parse(savedUser));
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      } catch (err) {
        console.error('Error parsing saved user:', err);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
    
    setLoading(false);
  }, []);

  /**
   * Login function
   */
  const login = async (email, password) => {
    try {
      setError(null);
      setLoading(true);
      
      const response = await api.post('/auth/login', { email, password });
      
      const { token, user } = response.data;
      
      // Vérifier si le compte est actif
      if (user.actif === false || user.actif === 'false') {
        setError('🚫 Votre compte est bloqué. Contactez l\'administration.');
        setLoading(false);
        return { success: false, error: '🚫 Votre compte est bloqué. Contactez l\'administration.' };
      }
      
      // Store in localStorage
      if (typeof window !== 'undefined') {
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
      }
      
      // Set axios default header
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      
      setUser(user);
      setLoading(false);
      
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.message || 'Email ou mot de passe incorrect';
      setError(message);
      setLoading(false);
      return { success: false, error: message };
    }
  };

  /**
   * Logout function
   */
  const logout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
    delete api.defaults.headers.common['Authorization'];
    setUser(null);
    setError(null);
  };

  /**
   * Update user function
   */
  const updateUser = (updatedUserData) => {
    setUser(updatedUserData);
    if (typeof window !== 'undefined') {
      localStorage.setItem('user', JSON.stringify(updatedUserData));
    }
  };

  /**
   * Refresh user data
   */
  const refreshUser = async () => {
    try {
      const response = await api.get('/auth/me');
      const updatedUser = response.data.data;
      setUser(updatedUser);
      
      if (typeof window !== 'undefined') {
        localStorage.setItem('user', JSON.stringify(updatedUser));
      }
    } catch (err) {
      console.error('Failed to refresh user:', err);
      // If refresh fails, logout
      logout();
    }
  };

  /**
   * Check if user has specific role(s)
   */
  const hasRole = (...roles) => {
    if (!user) return false;
    return roles.some(role => user.role?.toLowerCase() === role.toLowerCase());
  };

  /**
   * Check if user has permission for resource and action
   */
  const hasPermission = (resource, action) => {
    if (!user) return false;
    
    // Define permissions per role
    const permissions = {
      admin: {
        appointments: 'CRUD',
        users: 'CRUD',
        patients: 'CRUD',
        reports: 'CRUD',
        settings: 'CRUD',
      },
      medecin: {
        appointments: 'CRU',
        patients: 'RU',
        reports: 'R',
      },
      secretaire: {
        appointments: 'CRUD',
        patients: 'CRUD',
        reports: 'R',
      },
      patient: {
        appointments: 'CR',
        reports: 'R',
      },
    };
    
    const rolePerms = permissions[user.role?.toLowerCase()];
    if (!rolePerms) return false;
    
    const resourcePerms = rolePerms[resource];
    if (!resourcePerms) return false;
    
    return resourcePerms.includes(action.toUpperCase());
  };

  /**
   * Check if user is owner of resource
   */
  const isOwner = (resourceUserId) => {
    return user && user.id === resourceUserId;
  };

  /**
   * Check if user can perform action
   */
  const canPerform = (resource, action, resourceUserId = null) => {
    // Admin can do anything
    if (hasRole('admin')) return true;
    
    // Check permission
    if (!hasPermission(resource, action)) return false;
    
    // If resource has owner, check ownership
    if (resourceUserId && !isOwner(resourceUserId)) {
      // Secretaire can access all
      if (hasRole('secretaire')) return true;
      return false;
    }
    
    return true;
  };

  const value = {
    user,
    loading,
    error,
    login,
    logout,
    updateUser,
    refreshUser,
    isAuthenticated: !!user,
    hasRole,
    hasPermission,
    isOwner,
    canPerform,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Hook to use auth context
 */
export function useAuth() {
  const context = useContext(AuthContext);
  
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  
  return context;
}
