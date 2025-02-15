import Question from "../models/Question.model.js";
import { initializeMetadata, updateDocumentMetadata } from './metadata.controller.js';

export const createQuestion = async (req, res) => {
    try {
        if (!req.admin?.adminId) {
            return res.status(401).json({ message: 'User ID is required for metadata' });
        }
        const metadata = initializeMetadata(req);
        const newQuestion = new Question({
            ...req.body,
            metadata,
            is_disabled: false,
            is_deleted: false
        });
        await newQuestion.save();
        res.status(201).json(newQuestion);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const getQuestions = async (req, res) => {
    try {
        const questions = await Question.find({ is_deleted: false });
        res.status(200).json(questions);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const getQuestionById = async (req, res) => {
    try {
        const question = await Question.findOne({ _id: req.params.id, is_deleted: false });
        if (!question) return res.status(404).json({ message: 'Question not found' });
        res.status(200).json(question);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const updateQuestion = async (req, res) => {
    try {
        const question = await Question.findOne({ _id: req.params.id, is_deleted: false });
        if (!question) {
            return res.status(404).json({ message: 'Question not found' });
        }

        const updatedMetadata = updateDocumentMetadata(req, question.metadata);
        
        const updatedQuestion = await Question.findByIdAndUpdate(
            req.params.id,
            {
                ...req.body,
                metadata: updatedMetadata
            },
            { new: true }
        );

        res.status(200).json(updatedQuestion);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const deleteQuestion = async (req, res) => {
    try {
        const question = await Question.findOne({ _id: req.params.id, is_deleted: false });
        if (!question) {
            return res.status(404).json({ message: 'Question not found' });
        }

        const updatedMetadata = updateDocumentMetadata(req, question.metadata);
        
        await Question.findByIdAndUpdate(req.params.id, {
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