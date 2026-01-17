/**
 * ============================================
 * NOTIFICATIONS UTILITY
 * ============================================
 * 
 * Gestion des notifications en temps réel
 * Stockage dans localStorage pour persistance
 */

const NOTIFICATIONS_KEY = 'medical_notifications';

// Get all notifications for a user
export const getNotifications = (userId) => {
  try {
    const stored = localStorage.getItem(`${NOTIFICATIONS_KEY}_${userId}`);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Erreur lecture notifications:', error);
    return [];
  }
};

// Add a new notification
export const addNotification = (userId, notification) => {
  try {
    const notifications = getNotifications(userId);
    const newNotification = {
      id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString(),
      read: false,
      ...notification
    };
    
    notifications.unshift(newNotification); // Add to beginning
    
    // Keep only last 50 notifications
    const trimmedNotifications = notifications.slice(0, 50);
    
    localStorage.setItem(
      `${NOTIFICATIONS_KEY}_${userId}`,
      JSON.stringify(trimmedNotifications)
    );
    
    return newNotification;
  } catch (error) {
    console.error('Erreur ajout notification:', error);
    return null;
  }
};

// Mark notification as read
export const markAsRead = (userId, notificationId) => {
  try {
    const notifications = getNotifications(userId);
    const updated = notifications.map(notif =>
      notif.id === notificationId ? { ...notif, read: true } : notif
    );
    
    localStorage.setItem(
      `${NOTIFICATIONS_KEY}_${userId}`,
      JSON.stringify(updated)
    );
    
    return true;
  } catch (error) {
    console.error('Erreur marquage notification:', error);
    return false;
  }
};

// Mark all notifications as read
export const markAllAsRead = (userId) => {
  try {
    const notifications = getNotifications(userId);
    const updated = notifications.map(notif => ({ ...notif, read: true }));
    
    localStorage.setItem(
      `${NOTIFICATIONS_KEY}_${userId}`,
      JSON.stringify(updated)
    );
    
    return true;
  } catch (error) {
    console.error('Erreur marquage toutes notifications:', error);
    return false;
  }
};

// Get unread count
export const getUnreadCount = (userId) => {
  const notifications = getNotifications(userId);
  return notifications.filter(n => !n.read).length;
};

// Delete a notification
export const deleteNotification = (userId, notificationId) => {
  try {
    const notifications = getNotifications(userId);
    const filtered = notifications.filter(notif => notif.id !== notificationId);
    
    localStorage.setItem(
      `${NOTIFICATIONS_KEY}_${userId}`,
      JSON.stringify(filtered)
    );
    
    return true;
  } catch (error) {
    console.error('Erreur suppression notification:', error);
    return false;
  }
};

// Clear all notifications
export const clearAllNotifications = (userId) => {
  try {
    localStorage.removeItem(`${NOTIFICATIONS_KEY}_${userId}`);
    return true;
  } catch (error) {
    console.error('Erreur nettoyage notifications:', error);
    return false;
  }
};

// Create appointment notification
export const createAppointmentNotification = (medecinId, patientInfo, appointmentInfo, action) => {
  const actions = {
    created: {
      icon: '📅',
      title: 'Nouveau rendez-vous',
      color: 'blue'
    },
    modified: {
      icon: '✏️',
      title: 'Rendez-vous modifié',
      color: 'orange'
    },
    cancelled: {
      icon: '❌',
      title: 'Rendez-vous annulé',
      color: 'red'
    }
  };
  
  const actionData = actions[action] || actions.created;
  
  const notification = {
    type: 'appointment',
    action: action,
    icon: actionData.icon,
    title: actionData.title,
    color: actionData.color,
    patient: {
      id: patientInfo.id,
      nom: patientInfo.nom,
      prenom: patientInfo.prenom,
      avatar: patientInfo.avatar || null
    },
    appointment: {
      id: appointmentInfo.id,
      date: appointmentInfo.date,
      heure: appointmentInfo.heure,
      duree: appointmentInfo.duree,
      motif: appointmentInfo.motif
    }
  };
  
  return addNotification(medecinId, notification);
};
