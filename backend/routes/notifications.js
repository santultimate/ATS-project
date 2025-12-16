const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const logger = require('../services/logger');

/**
 * GET /api/notifications
 * Get notifications for a user (query param: userId)
 */
router.get('/', async (req, res) => {
  try {
    const userId = parseInt(req.query.userId);
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;
    const unreadOnly = req.query.unreadOnly === 'true';

    if (!userId || isNaN(userId)) {
      return res.status(400).json({
        success: false,
        message: 'userId query parameter is required',
      });
    }

    const notifications = await Notification.findByUserId(userId, {
      limit,
      offset,
      unreadOnly,
    });

    const unreadCount = await Notification.getUnreadCount(userId);

    res.json({
      success: true,
      data: notifications,
      unread_count: unreadCount,
      pagination: {
        limit,
        offset,
        count: notifications.length,
      },
    });
  } catch (error) {
    logger.error('Error getting notifications:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting notifications',
    });
  }
});

/**
 * PATCH /api/notifications/:id/read
 * Mark notification as read
 */
router.patch('/:id/read', async (req, res) => {
  try {
    const userId = parseInt(req.query.userId);

    if (!userId || isNaN(userId)) {
      return res.status(400).json({
        success: false,
        message: 'userId query parameter is required',
      });
    }

    const notification = await Notification.markAsRead(parseInt(req.params.id), userId);
    
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }
    
    res.json({
      success: true,
      data: notification,
    });
  } catch (error) {
    logger.error('Error marking notification as read:', error);
    res.status(500).json({
      success: false,
      message: 'Error marking notification as read',
    });
  }
});

/**
 * PATCH /api/notifications/read-all
 * Mark all notifications as read for a user
 */
router.patch('/read-all', async (req, res) => {
  try {
    const userId = parseInt(req.query.userId);

    if (!userId || isNaN(userId)) {
      return res.status(400).json({
        success: false,
        message: 'userId query parameter is required',
      });
    }

    const count = await Notification.markAllAsRead(userId);
    
    res.json({
      success: true,
      message: `${count} notifications marked as read`,
      count,
    });
  } catch (error) {
    logger.error('Error marking all notifications as read:', error);
    res.status(500).json({
      success: false,
      message: 'Error marking all notifications as read',
    });
  }
});

/**
 * DELETE /api/notifications/:id
 * Delete a notification
 */
router.delete('/:id', async (req, res) => {
  try {
    const userId = parseInt(req.query.userId);

    if (!userId || isNaN(userId)) {
      return res.status(400).json({
        success: false,
        message: 'userId query parameter is required',
      });
    }

    const deleted = await Notification.delete(parseInt(req.params.id), userId);
    
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }
    
    res.json({
      success: true,
      message: 'Notification deleted',
    });
  } catch (error) {
    logger.error('Error deleting notification:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting notification',
    });
  }
});

module.exports = router;

