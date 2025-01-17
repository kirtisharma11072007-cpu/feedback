import mongoose from "mongoose";
import Year from "../models/Year.model.js";
import { initializeMetadata, updateDocumentMetadata } from './metadata.controller.js';

export const createYear = async (req, res) => {
    try {
        if (!req.admin?.adminId) {
            return res.status(401).json({ message: 'User ID is required for metadata' });
        }
        
        const metadata = initializeMetadata(req);
        const newYear = new Year({
            ...req.body,
            metadata,
            is_disabled: false,
            is_deleted: false
        });
        
        await newYear.save();
        res.status(201).json(newYear);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const getYears = async (req, res) => {
    try {
        const years = await Year.find({ is_deleted: false });
        res.status(200).json(years);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const getYearById = async (req, res) => {
    try {
        const year = await Year.findOne({ _id: req.params.id, is_deleted: false });
        if (!year) return res.status(404).json({ message: 'Year not found' });
        res.status(200).json(year);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const updateYear = async (req, res) => {
    try {
        const year = await Year.findOne({ _id: req.params.id, is_deleted: false });
        if (!year) {
            return res.status(404).json({ message: 'Year not found' });
        }

        const updatedMetadata = updateDocumentMetadata(req, year.metadata);
        const updatedYear = await Year.findByIdAndUpdate(
            req.params.id,
            {
                ...req.body,
                metadata: updatedMetadata
            },
            { new: true }
        );

        res.status(200).json(updatedYear);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const deleteYear = async (req, res) => {
    try {
        const year = await Year.findOne({ _id: req.params.id, is_deleted: false });
        if (!year) {
            return res.status(404).json({ message: 'Year not found' });
        }

        const updatedMetadata = updateDocumentMetadata(req, year.metadata);
        await Year.findByIdAndUpdate(req.params.id, {
            is_deleted: true,
            deletion_date: new Date(),
            metadata: updatedMetadata
        });

        res.status(204).send();
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

