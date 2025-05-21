import Subject from "../models/Subject.model.js";
import { initializeMetadata, updateDocumentMetadata } from './metadata.controller.js';

export const createSubject = async (req, res) => {
  try {
    if (!req.admin?.adminId) {
      return res.status(401).json({ message: 'User ID is required for metadata' });
    }
    const metadata = initializeMetadata(req);
    const newSubject = new Subject({
      ...req.body,
      metadata,
      is_disabled: false,
      is_deleted: false
    });
    await newSubject.save();
    res.status(201).json(newSubject);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getSubjects = async (req, res) => {
  try {
    const { branchId } = req.query;
    const query = { is_deleted: false };
    
    if (branchId) {
      query.branch = branchId;  // MongoDB will match if branchId exists in the array
    }
    
    const subjects = await Subject.find(query)
      .populate('branch', 'name _id')
      .sort({ name: 1 });

    res.status(200).json(subjects);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getSubjectsByBranch = async (req, res) => {
  try {
    const { branchId } = req.params;
    const subjects = await Subject.find({ 
      branch: branchId,  // MongoDB will match if branchId exists in the array
      is_deleted: false 
    }).populate('branch', 'name');
    
    res.status(200).json(subjects);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getSubjectById = async (req, res) => {
  try {
    const subject = await Subject.findOne({ _id: req.params.id, is_deleted: false });
    if (!subject) return res.status(404).json({ message: "Subject not found" });
    res.status(200).json(subject);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updateSubject = async (req, res) => {
  try {
    const subject = await Subject.findOne({ _id: req.params.id, is_deleted: false });
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }

    const updatedMetadata = updateDocumentMetadata(req, subject.metadata);
    
    const updatedSubject = await Subject.findByIdAndUpdate(
      req.params.id,
      {
        ...req.body,
        metadata: updatedMetadata
      },
      { new: true }
    );

    res.status(200).json(updatedSubject);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteSubject = async (req, res) => {
  try {
    const subject = await Subject.findOne({ _id: req.params.id, is_deleted: false });
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }

    const updatedMetadata = updateDocumentMetadata(req, subject.metadata);
    
    await Subject.findByIdAndUpdate(req.params.id, {
      is_deleted: true,
      is_disabled: true,
      deletion_date: new Date(),
      metadata: updatedMetadata
    });

    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
