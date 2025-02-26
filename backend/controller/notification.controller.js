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
    const userRole = req.admin.role;
    const userDesignation = req.admin.designation_id;

    let query = { is_deleted: false };

    if (userRole !== 'admin') {
      query.visibleTo = userDesignation;
    }

    const notifications = await Notification.find(query);
    res.status(200).json(notifications);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export default {
  createNotification,
  updateNotification,
  deleteNotification,
  getNotifications
};