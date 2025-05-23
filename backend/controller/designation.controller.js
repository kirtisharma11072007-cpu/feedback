import Designation from '../models/Designation.model.js';
import { initializeMetadata } from './metadata.controller.js';

export const getAllDesignations = async (req, res) => {
  try {
    const designations = await Designation.find({ is_deleted: false }).sort({ name: 1 });
    
    if (!designations || designations.length === 0) {
      return res.status(404).json({
        message: 'No designations found'
      });
    }
    
    res.json(designations);
  } catch (error) {
    console.error('Error in getAllDesignations:', error);
    res.status(500).json({
      message: 'Error fetching designations',
      error: error.message
    });
  }
};

export const createDesignation = async (req, res) => {
  try {
    const designationData = {
      ...req.body,
      metadata: initializeMetadata(req),
      is_disabled: false,
      is_deleted: false
    };

    const designation = new Designation(designationData);
    await designation.save();
    res.status(201).json(designation);
  } catch (error) {
    res.status(500).json({
      message: 'Error creating designation',
      error: error.message
    });
  }
};

export const updateDesignation = async (req, res) => {
  try {
    const designation = await Designation.findOne({ 
      _id: req.params.id,
      is_deleted: false 
    });

    if (!designation) {
      return res.status(404).json({ message: 'Designation not found' });
    }

    designation.name = req.body.name;
    designation.metadata.updated_at = new Date();
    designation.metadata.updated_by = req.user?._id || req.user?.id || 'system';

    await designation.save();
    res.json(designation);
  } catch (error) {
    res.status(500).json({
      message: 'Error updating designation',
      error: error.message
    });
  }
};

export const deleteDesignation = async (req, res) => {
  try {
    const designation = await Designation.findOne({ 
      _id: req.params.id,
      is_deleted: false 
    });

    if (!designation) {
      return res.status(404).json({ message: 'Designation not found' });
    }

    designation.is_deleted = true;
    designation.metadata.updated_at = new Date();
    designation.metadata.updated_by = req.user?._id || req.user?.id || 'system';

    await designation.save();
    res.json({ message: 'Designation deleted successfully' });
  } catch (error) {
    res.status(500).json({
      message: 'Error deleting designation',
      error: error.message
    });
  }
};
