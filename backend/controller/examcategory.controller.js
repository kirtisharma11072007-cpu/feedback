import ExamCategory from '../models/ExamCategory.model.js';
import { initializeMetadata, updateDocumentMetadata } from './metadata.controller.js';
import { createMetadataObject, extractRequestMetadata } from '../utils/metadata.utils.js';

export const createExamCategory = async (req, res) => {
  try {
    const { category, code, type } = req.body;
    const { ip, browser_name, user_id } = extractRequestMetadata(req);
    
    const examCategory = new ExamCategory({
      category,
      code,
      type,
      metadata: {
        created: createMetadataObject(user_id, ip, browser_name)
      },
      is_disabled: false,
      is_deleted: false
    });

    await examCategory.save();
    res.status(201).json(examCategory);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getExamCategories = async (req, res) => {
  try {
    const examCategories = await ExamCategory.find({ 
      is_deleted: false 
    }).sort({ category: 1 });
    res.json(examCategories);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateExamCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { category, code, type } = req.body;
    
    const existingExam = await ExamCategory.findById(id);
    if (!existingExam) {
      return res.status(404).json({ message: 'Exam category not found' });
    }

    if (existingExam.is_deleted) {
      return res.status(400).json({ message: 'Cannot update deleted exam category' });
    }

    // Update metadata using the existing metadata
    const updatedMetadata = updateDocumentMetadata(req, existingExam.metadata);
    
    const updatedExamCategory = await ExamCategory.findByIdAndUpdate(
      id,
      {
        category,
        code,
        type,
        metadata: updatedMetadata
      },
      { new: true }
    );

    res.json(updatedExamCategory);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteExamCategory = async (req, res) => {
  try {
    const { id } = req.params;
    
    const examCategory = await ExamCategory.findById(id);
    if (!examCategory) {
      return res.status(404).json({ message: 'Exam category not found' });
    }

    const updatedMetadata = updateDocumentMetadata(req, examCategory.metadata);
    
    const deletedExamCategory = await ExamCategory.findByIdAndUpdate(
      id,
      {
        is_deleted: true,
        is_disabled: true,
        deletion_date: new Date(),
        metadata: updatedMetadata
      },
      { new: true }
    );

    res.json(deletedExamCategory);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};