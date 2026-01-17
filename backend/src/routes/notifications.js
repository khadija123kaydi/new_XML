/**
 * ============================================
 * ROUTES - NOTIFICATIONS
 * ============================================
 * 
 * Gestion des notifications utilisateur
 * - Récupération des notifications
 * - Marquer comme lu
 * - Supprimer notifications
 */

const express = require('express');
const router = express.Router();
const fs = require('fs').promises;
const path = require('path');
const colors = require('colors');
const { authMiddleware } = require('../middleware/auth');

// Path to notifications file
const NOTIFICATIONS_FILE = path.join(__dirname, '../data/notifications.json');

/**
 * ============================================
 * HELPER FUNCTIONS
 * ============================================
 */

// Read notifications from file
const readNotifications = async () => {
  try {
    const data = await fs.readFile(NOTIFICATIONS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    if (error.code === 'ENOENT') {
      // File doesn't exist, create it
      await fs.writeFile(NOTIFICATIONS_FILE, JSON.stringify([], null, 2));
      return [];
    }
    throw error;
  }
};

// Write notifications to file
const writeNotifications = async (notifications) => {
  await fs.writeFile(NOTIFICATIONS_FILE, JSON.stringify(notifications, null, 2));
};

/**
 * ============================================
 * GET /api/notifications
 * ============================================
 * Récupère les notifications de l'utilisateur
 */
router.get('/', async (req, res, next) => {
  try {
    // Support both authenticated and query param userId
    const userId = req.user?.id || req.query.userId;
    
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'userId is required'
      });
    }
    
    const { unreadOnly, limit } = req.query;

    let notifications = await readNotifications();

    // Filter by user
    notifications = notifications.filter(n => n.userId === userId);

    // Filter unread only
    if (unreadOnly === 'true') {
      notifications = notifications.filter(n => !n.read);
    }

    // Sort by timestamp (newest first)
    notifications.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    // Limit results
    if (limit) {
      notifications = notifications.slice(0, parseInt(limit));
    }

    // Count unread
    const unreadCount = notifications.filter(n => !n.read).length;

    console.log(colors.green(`✓ Retrieved ${notifications.length} notifications for user ${userId}`));

    res.json({
      success: true,
      data: notifications,
      unreadCount,
      total: notifications.length,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * ============================================
 * POST /api/notifications
 * ============================================
 * Crée une nouvelle notification (internal use)
 */
router.post('/', async (req, res, next) => {
  try {
    const { userId, message, type, metadata } = req.body;

    if (!userId || !message || !type) {
      return res.status(400).json({
        success: false,
        message: 'userId, message, and type are required',
      });
    }

    const notifications = await readNotifications();

    const newNotification = {
      id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId,
      message,
      type, // 'appointment_created', 'appointment_modified', 'appointment_cancelled', 'appointment_reminder'
      read: false,
      timestamp: new Date().toISOString(),
      metadata: metadata || {},
    };

    notifications.push(newNotification);
    await writeNotifications(notifications);

    console.log(colors.green(`✓ Notification created for user ${userId}: ${message}`));

    res.status(201).json({
      success: true,
      message: 'Notification created successfully',
      data: newNotification,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * ============================================
 * PATCH /api/notifications/:id/read
 * ============================================
 * Marque une notification comme lue
 */
router.patch('/:id/read', async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.body.userId || req.query.userId;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'userId is required',
      });
    }

    const notifications = await readNotifications();
    const notification = notifications.find(n => n.id === id && n.userId === userId);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }

    notification.read = true;
    await writeNotifications(notifications);

    console.log(colors.green(`✓ Notification ${id} marked as read for user ${userId}`));

    res.json({
      success: true,
      message: 'Notification marked as read',
      data: notification,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * ============================================
 * POST /api/notifications/mark-all-read
 * ============================================
 * Marque toutes les notifications comme lues
 */
router.post('/mark-all-read', async (req, res, next) => {
  try {
    const userId = req.user?.id || req.body.userId;
    
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'userId is required'
      });
    }

    const notifications = await readNotifications();
    let count = 0;

    notifications.forEach(n => {
      if (n.userId === userId && !n.read) {
        n.read = true;
        count++;
      }
    });

    await writeNotifications(notifications);

    console.log(colors.green(`✓ Marked ${count} notifications as read for user ${userId}`));

    res.json({
      success: true,
      message: `${count} notifications marked as read`,
      count,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * ============================================
 * DELETE /api/notifications/:id
 * ============================================
 * Supprime une notification
 */
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.body.userId || req.query.userId;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'userId is required',
      });
    }

    let notifications = await readNotifications();
    const initialLength = notifications.length;

    notifications = notifications.filter(n => !(n.id === id && n.userId === userId));

    if (notifications.length === initialLength) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }

    await writeNotifications(notifications);

    console.log(colors.green(`✓ Notification ${id} deleted for user ${userId}`));

    res.json({
      success: true,
      message: 'Notification deleted successfully',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * ============================================
 * DELETE /api/notifications
 * ============================================
 * Supprime toutes les notifications de l'utilisateur
 */
router.delete('/', async (req, res, next) => {
  try {
    const userId = req.user?.id || req.body.userId;
    
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'userId is required'
      });
    }

    let notifications = await readNotifications();
    const initialLength = notifications.length;

    notifications = notifications.filter(n => n.userId !== userId);
    const deletedCount = initialLength - notifications.length;

    await writeNotifications(notifications);

    console.log(colors.green(`✓ Deleted ${deletedCount} notifications for user ${userId}`));

    res.json({
      success: true,
      message: `${deletedCount} notifications deleted successfully`,
      count: deletedCount,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
