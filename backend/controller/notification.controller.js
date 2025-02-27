import Notification from '../models/notification.model.js';

import { initializeMetadata, updateDocumentMetadata } from './metadata.controller.js';

const createNotification = async (req, res) => {
  try {
    if (!req.admin?.adminId) {
      return res.status(401).json({ message: 'User ID is required for metadata' });
    }
    const metadata = initializeMetadata(req);
    const notificationData = {
      ...req.body,
      metadata
    };
    console.log('Creating notification with data:', notificationData);
    const notification = new Notification(notificationData);
    await notification.save();
    res.status(201).json(notification);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

const updateNotification = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      return res.status(404).json({ error: 'Notification not found' });
    }
    const updatedMetadata = updateDocumentMetadata(req, notification.metadata);
    const updateData = {
      ...req.body,
      metadata: updatedMetadata
    };
    console.log('Updating notification with data:', updateData);
    const updatedNotification = await Notification.findByIdAndUpdate(req.params.id, updateData, { new: true });
    res.status(200).json(updatedNotification);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

const deleteNotification = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      return res.status(404).json({ error: 'Notification not found' });
    }
    const updatedMetadata = updateDocumentMetadata(req, notification.metadata);
    await Notification.findByIdAndUpdate(req.params.id, {
      is_deleted: true,
      is_disabled: true,
      metadata: updatedMetadata
    });
    res.status(200).json({ message: 'Notification deleted successfully' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

const getNotifications = async (req, res) => {
  try {
    const userRole = req.admin?.role;
    const userDesignation = req.admin?.designation_id;
    const currentDate = new Date();
    
    currentDate.setHours(0, 0, 0, 0);

    let query = { is_deleted: false, is_disabled: false };

    if (userRole !== 'admin') {
      query = {
        ...query,
        $and: [
          { dateFrom: { $lte: new Date(currentDate.setHours(23, 59, 59, 999)) } }, // Include full current day
          { dateTo: { $gte: new Date(currentDate.setHours(0, 0, 0, 0)) } }  // Include start of current day
        ],
        visibleTo: userDesignation
      };
    }

    console.log('Notification query:', query);

    const notifications = await Notification.find(query).sort({ priority: -1, dateFrom: -1 });
    console.log('Fetched notifications:', notifications);
    res.status(200).json(notifications);
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(400).json({ error: error.message });
  }
};

const getPublicLoginNotifications = async (req, res) => {
  try {
    const currentDate = new Date();
    
    currentDate.setHours(0, 0, 0, 0);

    const query = {
      displayAt: 'Login',
      is_deleted: false, 
      is_disabled: false,
      $and: [
        { dateFrom: { $lte: new Date(currentDate.setHours(23, 59, 59, 999)) } },
        { dateTo: { $gte: new Date(currentDate.setHours(0, 0, 0, 0)) } }  
      ]
    };

    const notifications = await Notification.find(query).sort({ priority: -1, dateFrom: -1 });

    if (notifications.length === 0) {
      return res.status(404).json({ message: 'No active notifications found' });
    }

    res.status(200).json(notifications);
  } catch (error) {
    console.error('Error fetching public notifications:', error);
    res.status(400).json({ error: error.message });
  }
};

export default {
  createNotification,
  updateNotification,
  deleteNotification,
  getNotifications,
  getPublicLoginNotifications
};