/**
 * ============================================
 * PROFILE PAGE - ULTRA PROFESSIONAL
 * ============================================
 * 
 * Page de profil avec modification complète
 * Upload d'avatar, changement de mot de passe
 */

'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { useTranslation } from '../../../hooks/useTranslation';
import AutoTranslate from '../../../components/common/AutoTranslate';
import api from '../../../utils/api';
import Header from '../../../components/common/Header';

// Composants de formulaire réutilisables
const Input = ({ label, error, ...props }) => (
  <div>
    <label className="block text-sm font-semibold text-gray-700 mb-2">{label}</label>
    <input
      className={`w-full px-4 py-3 border-2 ${
        error ? 'border-red-500' : 'border-gray-200'
      } rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
        props.disabled ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'
      }`}
      {...props}
    />
    {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
  </div>
);

const Select = ({ label, options, error, ...props }) => (
  <div>
    <label className="block text-sm font-semibold text-gray-700 mb-2">{label}</label>
    <select
      className={`w-full px-4 py-3 border-2 ${
        error ? 'border-red-500' : 'border-gray-200'
      } rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
        props.disabled ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'
      }`}
      {...props}
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
    {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
  </div>
);

export default function ProfilePage() {
  const { user, loading: authLoading, updateUser } = useAuth();
  const { t } = useTranslation();
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({});
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [isSubmittingPassword, setIsSubmittingPassword] = useState(false);
  const [toast, setToast] = useState(null);

  const fileInputRef = useRef(null);

  useEffect(() => {
    const fetchUserData = async () => {
      if (!user?.id) return;

      try {
        setLoading(true);
        const response = await api.get(`/users/${user.id}`);
        const data = response.data.data;
        setUserData(data);
        setFormData(data);
        setLoading(false);
      } catch (err) {
        console.error('Erreur lors du chargement du profil:', err);
        setError('Erreur lors du chargement du profil');
        setLoading(false);
      }
    };

    fetchUserData();
  }, [user]);

  // Afficher les toasts temporaires
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setToast(null);
      }, toast.duration || 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleEditChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Vérifier le type
    if (!file.type.startsWith('image/')) {
      setToast({ type: 'error', message: 'Veuillez sélectionner une image valide' });
      return;
    }

    // Vérifier la taille (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setToast({ type: 'error', message: 'L\'image ne doit pas dépasser 5MB' });
      return;
    }

    setAvatarFile(file);

    // Prévisualisation
    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatarPreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const uploadAvatar = async () => {
    if (!avatarPreview) return null;

    try {
      setUploadingAvatar(true);

      // Envoyer l'image en base64
      const response = await api.post('/upload/avatar', {
        avatar: avatarPreview, // C'est déjà en base64
        userId: user.id,
      });

      setUploadingAvatar(false);
      return response.data.data.path;
    } catch (error) {
      console.error('Erreur lors de l\'upload de l\'avatar:', error);
      setUploadingAvatar(false);
      throw error;
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();

    try {
      let avatarPath = formData.avatar;

      // Upload de l'avatar si un nouveau fichier est sélectionné
      if (avatarPreview && avatarFile) {
        avatarPath = await uploadAvatar();
      }

      const updatedData = {
        ...formData,
        avatar: avatarPath,
      };

      const response = await api.put(`/users/${user.id}`, updatedData);
      
      setUserData(response.data.data);
      setFormData(response.data.data);
      setIsEditing(false);
      setAvatarFile(null);
      setAvatarPreview(null);
      
      // Mettre à jour le contexte Auth
      if (updateUser) {
        updateUser(response.data.data);
      }

      setToast({ type: 'success', message: '✅ Profil mis à jour avec succès!' });
    } catch (err) {
      console.error('Erreur lors de la mise à jour du profil:', err);
      setToast({ type: 'error', message: err.response?.data?.message || 'Erreur lors de la mise à jour du profil' });
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    
    // Réinitialiser les erreurs
    setPasswordErrors({});
    
    // Validation
    const errors = {};
    
    if (!passwordForm.currentPassword) {
      errors.currentPassword = 'Mot de passe actuel requis';
    }
    
    if (!passwordForm.newPassword) {
      errors.newPassword = 'Nouveau mot de passe requis';
    } else if (passwordForm.newPassword.length < 6) {
      errors.newPassword = 'Le mot de passe doit contenir au moins 6 caractères';
    }
    
    if (passwordForm.newPassword !== passwordForm.confirmNewPassword) {
      errors.confirmNewPassword = 'Les mots de passe ne correspondent pas';
    }
    
    if (Object.keys(errors).length > 0) {
      setPasswordErrors(errors);
      return;
    }
    
    try {
      setIsSubmittingPassword(true);
      
      // Vérifier l'ancien mot de passe via l'API d'authentification
      await api.post('/auth/login', {
        email: userData.email,
        password: passwordForm.currentPassword,
      });
      
      // Si succès, mettre à jour avec le nouveau mot de passe
      await api.put(`/users/${user.id}`, {
        password: passwordForm.newPassword,
      });
      
      setToast({ type: 'success', message: '✅ Mot de passe modifié avec succès!' });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
      setIsSubmittingPassword(false);
    } catch (err) {
      console.error('Erreur lors du changement de mot de passe:', err);
      if (err.response?.status === 401) {
        setPasswordErrors({ currentPassword: 'Mot de passe actuel incorrect' });
      } else {
        setToast({ type: 'error', message: 'Erreur lors du changement de mot de passe' });
      }
      setIsSubmittingPassword(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-600 border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">{t('profile.loading')}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-red-600 text-center">
        <p>{error}</p>
      </div>
    );
  }

  if (!userData) {
    return null;
  }

  const currentAvatar = avatarPreview || (userData.avatar ? `http://localhost:5000${userData.avatar}` : null);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      <Header
        title={
          <div className="flex items-center gap-3">
            <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <span>{t('profile.title')}</span>
          </div>
        }
        subtitle={t('profile.subtitle')}
      />

      <div className="container mx-auto p-6 max-w-5xl">
        {/* Avatar Section */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8 mb-6">
          <div className="flex flex-col md:flex-row items-center gap-6">
            {/* Avatar Display */}
            <div className="relative">
              {currentAvatar ? (
                <img
                  src={currentAvatar}
                  alt="Avatar"
                  className="w-32 h-32 rounded-full object-cover ring-4 ring-blue-500 shadow-xl"
                />
              ) : (
                <div className="w-32 h-32 bg-gradient-to-br from-blue-600 to-cyan-600 rounded-full flex items-center justify-center text-white font-bold text-5xl shadow-xl ring-4 ring-blue-500">
                  {userData.prenom?.charAt(0)}{userData.nom?.charAt(0)}
                </div>
              )}
              {isEditing && (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-0 right-0 w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white hover:bg-blue-700 transition-colors shadow-lg"
                  title={t('profile.changePhoto')}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
            </div>

            {/* Avatar Info */}
            <div className="flex-1 text-center md:text-left">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">
                <AutoTranslate text={`${userData.prenom} ${userData.nom}`} />
              </h2>
              <p className="text-lg text-blue-600 capitalize font-semibold mb-4">
                {userData.role === 'medecin' ? `👨‍⚕️ ${t('sidebar.doctor')}` : 
                 userData.role === 'patient' ? `👤 ${t('sidebar.patient')}` :
                 userData.role === 'secretaire' ? `👩‍💼 ${t('sidebar.secretary')}` : `👨‍💼 ${t('sidebar.admin')}`}
              </p>
              {avatarFile && (
                <p className="text-sm text-green-600 flex items-center gap-2 justify-center md:justify-start">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  {t('profile.newPhotoSelected')}
                </p>
              )}
            </div>

            {/* Action Button */}
            <button
              onClick={() => {
                setIsEditing(!isEditing);
                if (isEditing) {
                  setFormData(userData);
                  setAvatarFile(null);
                  setAvatarPreview(null);
                }
              }}
              className={`px-6 py-3 rounded-xl font-semibold transition-all shadow-lg hover:shadow-xl ${
                isEditing
                  ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  : 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white hover:from-blue-700 hover:to-cyan-700'
              }`}
            >
              {isEditing ? t('common.cancel') : t('profile.editProfile')}
            </button>
          </div>
        </div>

        {/* Profile Information */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8 mb-6">
          <h3 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
            <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {t('profile.personalInfo')}
          </h3>

          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Input
                label={t('profile.firstName')}
                name="prenom"
                value={formData.prenom || ''}
                onChange={handleEditChange}
                disabled={!isEditing}
                required
              />
              <Input
                label={t('profile.lastName')}
                name="nom"
                value={formData.nom || ''}
                onChange={handleEditChange}
                disabled={!isEditing}
                required
              />
              <Input
                label={t('profile.email')}
                name="email"
                type="email"
                value={formData.email || ''}
                onChange={handleEditChange}
                disabled={!isEditing}
                required
              />
              <Input
                label={t('profile.phone')}
                name="telephone"
                value={formData.telephone || ''}
                onChange={handleEditChange}
                disabled={!isEditing}
              />
              <Input
                label={t('profile.birthDate')}
                name="dateNaissance"
                type="date"
                value={formData.dateNaissance || ''}
                onChange={handleEditChange}
                disabled={!isEditing}
              />
              <Select
                label={t('profile.gender')}
                name="genre"
                options={[
                  { value: 'homme', label: t('profile.male') },
                  { value: 'femme', label: t('profile.female') },
                ]}
                value={formData.genre || ''}
                onChange={handleEditChange}
                disabled={!isEditing}
              />
              {userData.role === 'medecin' && (
                isEditing ? (
                  <Input
                    label={t('profile.specialty')}
                    name="specialite"
                    value={formData.specialite || ''}
                    onChange={handleEditChange}
                    disabled={false}
                  />
                ) : (
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">{t('profile.specialty')}</label>
                    <div className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-100">
                      <AutoTranslate text={formData.specialite || ''} />
                    </div>
                  </div>
                )
              )}
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">{t('profile.address')}</label>
              <textarea
                name="adresse"
                value={formData.adresse || ''}
                onChange={handleEditChange}
                disabled={!isEditing}
                rows={3}
                className={`w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
                  !isEditing ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'
                }`}
              />
            </div>
            {isEditing && (
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setFormData(userData);
                    setAvatarFile(null);
                    setAvatarPreview(null);
                  }}
                  className="px-6 py-3 border-2 border-gray-300 rounded-xl text-gray-700 font-semibold hover:bg-gray-50 transition-colors"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={uploadingAvatar}
                  className="px-6 py-3 bg-gradient-to-r from-green-600 to-green-500 text-white rounded-xl font-semibold hover:from-green-700 hover:to-green-600 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {uploadingAvatar ? t('profile.uploading') : t('profile.saveChanges')}
                </button>
              </div>
            )}
          </form>
        </div>

        {/* Change Password Section */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8">
          <h3 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
            <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            {t('profile.changePassword')}
          </h3>

          <form onSubmit={handleChangePassword} className="space-y-5">
            <Input
              label={t('profile.currentPassword')}
              type="password"
              name="currentPassword"
              value={passwordForm.currentPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
              error={passwordErrors.currentPassword}
            />
            <Input
              label={t('profile.newPassword')}
              type="password"
              name="newPassword"
              value={passwordForm.newPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
              error={passwordErrors.newPassword}
            />
            <Input
              label={t('profile.confirmNewPassword')}
              type="password"
              name="confirmNewPassword"
              value={passwordForm.confirmNewPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, confirmNewPassword: e.target.value })}
              error={passwordErrors.confirmNewPassword}
            />
            <div className="flex justify-end pt-4 border-t border-gray-200">
              <button
                type="submit"
                disabled={isSubmittingPassword}
                className="px-6 py-3 bg-gradient-to-r from-red-600 to-red-500 text-white rounded-xl font-semibold hover:from-red-700 hover:to-red-600 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmittingPassword ? t('profile.changing') : t('profile.changePasswordButton')}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 px-6 py-4 rounded-xl shadow-2xl text-white font-semibold animate-slideInRight z-50 ${
            toast.type === 'success' ? 'bg-gradient-to-r from-green-600 to-green-500' : 'bg-gradient-to-r from-red-600 to-red-500'
          }`}
        >
          <div className="flex items-center gap-3">
            {toast.type === 'success' ? (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}
