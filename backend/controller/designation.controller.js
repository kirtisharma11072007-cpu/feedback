import Designation from '../models/Designation.model.js';
import { initializeMetadata } from './metadata.controller.js';

export const getAllDesignations = async (req, res) => {
  try {
    console.log('Fetching designations...');
    const designations = await Designation.find({ is_deleted: false }).sort({ name: 1 });
    console.log('Found designations:', designations);
    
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
