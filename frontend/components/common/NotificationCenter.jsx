/**
 * ============================================
 * NOTIFICATION CENTER COMPONENT
 * ============================================
 * 
 * Centre de notifications avec dropdown
 * Bell icon + badge + liste notifications
 */

'use client';

import { useState } from 'react';
import { useNotifications } from '../../hooks/useNotifications';
import { useTranslation } from '../../hooks/useTranslation';

export default function NotificationCenter() {
  const [isOpen, setIsOpen] = useState(false);
  const { notifications, unreadCount, markAsRead, markAllAsRead, deleteNotification, clearAll } = useNotifications();
  const { t } = useTranslation();

  /**
   * Get notification icon based on type
   */
  const getNotificationIcon = (type) => {
    const icons = {
      appointment_created: { emoji: '📅', color: 'bg-blue-100 text-blue-600' },
      appointment_modified: { emoji: '✏️', color: 'bg-yellow-100 text-yellow-600' },
      appointment_cancelled: { emoji: '❌', color: 'bg-red-100 text-red-600' },
      appointment_confirmed: { emoji: '✅', color: 'bg-green-100 text-green-600' },
      appointment_reminder: { emoji: '🔔', color: 'bg-purple-100 text-purple-600' },
      push: { emoji: '📌', color: 'bg-gray-100 text-gray-600' },
    };
    return icons[type] || { emoji: 'ℹ️', color: 'bg-gray-100 text-gray-600' };
  };

  /**
   * Get relative time (e.g., "Il y a 5 min")
   */
  const getRelativeTime = (timestamp) => {
    const now = new Date();
    const notifDate = new Date(timestamp);
    const diffMs = now - notifDate;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return t('notifications.justNow');
    if (diffMins < 60) return t('notifications.minutesAgo', { count: diffMins });
    if (diffHours < 24) return t('notifications.hoursAgo', { count: diffHours });
    return t('notifications.daysAgo', { count: diffDays });
  };

  /**
   * Handle notification click
   */
  const handleNotificationClick = async (notification) => {
    if (!notification.read) {
      await markAsRead(notification.id);
    }
    
    // Navigate to related page if metadata contains link
    if (notification.metadata?.appointmentId) {
      // TODO: Navigate to appointment detail
      console.log('Navigate to appointment:', notification.metadata.appointmentId);
    }
  };

  return (
    <div className="relative">
      {/* Bell Icon Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-xl hover:bg-gray-100 transition-all duration-200"
        aria-label={t('notifications.title')}
      >
        <svg
          className="w-6 h-6 text-gray-700"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>

        {/* Badge - More visible */}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-bold text-white bg-red-500 rounded-full border-2 border-white shadow-lg animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <>
          {/* Overlay */}
          <div
            className="fixed inset-0 z-30"
            onClick={() => setIsOpen(false)}
          />

          {/* Dropdown Content */}
          <div className="absolute right-0 mt-2 w-96 bg-white rounded-2xl shadow-2xl border border-gray-200 z-40 animate-slideDown overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-cyan-50">
              <h3 className="text-lg font-bold text-gray-900">
                {t('notifications.title')}
              </h3>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="text-xs text-blue-600 hover:text-blue-700 font-semibold px-3 py-1.5 rounded-lg hover:bg-blue-100 transition-all"
                  >
                    {t('notifications.markAllRead')}
                  </button>
                )}
                {notifications.length > 0 && (
                  <button
                    onClick={clearAll}
                    className="text-xs text-red-600 hover:text-red-700 font-semibold px-3 py-1.5 rounded-lg hover:bg-red-100 transition-all"
                  >
                    {t('notifications.clearAll')}
                  </button>
                )}
              </div>
            </div>

            {/* Notifications List */}
            <div className="max-h-[28rem] overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 px-4">
                  <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                    <svg
                      className="w-10 h-10 text-gray-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                      />
                    </svg>
                  </div>
                  <p className="text-gray-500 text-center font-medium">
                    {t('notifications.noNotifications')}
                  </p>
                  <p className="text-gray-400 text-sm text-center mt-1">
                    Vous êtes à jour !
                  </p>
                </div>
              ) : (
                notifications.map((notification) => {
                  const icon = getNotificationIcon(notification.type);
                  const actor = notification.actor;
                  const hasActor = actor && actor.nom;
                  
                  // Get avatar initials
                  const getInitials = () => {
                    if (hasActor) {
                      const firstInitial = actor.prenom ? actor.prenom.charAt(0).toUpperCase() : '';
                      const lastInitial = actor.nom ? actor.nom.charAt(0).toUpperCase() : '';
                      return `${firstInitial}${lastInitial}`;
                    }
                    return '?';
                  };
                  
                  // Avatar component with fallback
                  const AvatarComponent = ({ actor, icon }) => {
                    const [imgError, setImgError] = useState(false);
                    const hasAvatar = actor && actor.avatar && !imgError;
                    const initials = getInitials();
                    
                    return (
                      <div className="relative w-12 h-12 flex-shrink-0">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-semibold text-sm shadow-md overflow-hidden">
                          {hasAvatar ? (
                            <img
                              src={`http://localhost:5000${actor.avatar}`}
                              alt={`${actor.prenom} ${actor.nom}`}
                              className="w-full h-full object-cover rounded-full"
                              onError={() => setImgError(true)}
                            />
                          ) : (
                            <span>{initials}</span>
                          )}
                        </div>
                        {/* Small icon badge in corner */}
                        <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center ${icon.color} border-2 border-white shadow-sm`}>
                          <span className="text-xs">{icon.emoji}</span>
                        </div>
                      </div>
                    );
                  };
                  
                  return (
                    <div
                      key={notification.id}
                      className={`px-4 py-4 border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-all ${
                        !notification.read ? 'bg-blue-50 border-l-4 border-l-blue-500' : 'border-l-4 border-l-transparent'
                      }`}
                      onClick={() => handleNotificationClick(notification)}
                    >
                      <div className="flex items-start gap-3">
                        {/* Avatar or Icon */}
                        {hasActor ? (
                          <AvatarComponent actor={actor} icon={icon} />
                        ) : (
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${icon.color}`}>
                            <span className="text-xl">{icon.emoji}</span>
                          </div>
                        )}

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          {hasActor && (
                            <div className="flex items-center gap-2 mb-1">
                              <span className={`text-sm font-semibold ${!notification.read ? 'text-gray-900' : 'text-gray-700'}`}>
                                {actor.prenom} {actor.nom}
                              </span>
                              {actor.role && (
                                <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs font-medium rounded-full">
                                  {actor.role === 'medecin' ? 'Médecin' : actor.role === 'secretaire' ? 'Secrétaire' : actor.role === 'patient' ? 'Patient' : actor.role}
                                </span>
                              )}
                            </div>
                          )}
                          <p className={`text-sm leading-relaxed ${!notification.read ? 'font-semibold text-gray-900' : 'text-gray-700'}`}>
                            {notification.message}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-xs text-gray-500">
                              {getRelativeTime(notification.timestamp)}
                            </span>
                            {!notification.read && (
                              <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs font-semibold rounded-full">
                                Nouveau
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteNotification(notification.id);
                            }}
                            className="p-1.5 rounded-lg hover:bg-gray-200 transition-colors"
                            aria-label={t('common.delete')}
                          >
                            <svg
                              className="w-4 h-4 text-gray-400 hover:text-red-500"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M6 18L18 6M6 6l12 12"
                              />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            {notifications.length > 0 && (
              <div className="px-5 py-3 border-t border-gray-200 text-center bg-gray-50">
                <button className="text-sm text-blue-600 hover:text-blue-700 font-semibold hover:underline">
                  {t('notifications.viewAll')}
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
