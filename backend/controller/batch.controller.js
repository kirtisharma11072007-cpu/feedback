import mongoose from "mongoose";
import Batch from "../models/Batch.model.js";
import { initializeMetadata, updateDocumentMetadata } from './metadata.controller.js';

export const createBatch = async (req, res) => {
    try {
        const metadata = initializeMetadata(req);
        const newBatch = new Batch({
            ...req.body,
            metadata,
            is_disabled: false,
            is_deleted: false
        });
        await newBatch.save();
        res.status(201).json(newBatch);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

export const getBatches = async (req, res) => {
    try {
        const { branchId } = req.query;
        let query = { is_deleted: false };

        if (branchId) {
            query.branchId = branchId;
        }

        const batches = await Batch.find(query);
        res.status(200).json(batches);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

export const getBatchById = async (req, res) => {
    try {
        const batch = await Batch.findOne({ _id: req.params.id, is_deleted: false });
        if (!batch) return res.status(404).json({ message: 'Batch not found' });
        res.status(200).json(batch);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

export const updateBatch = async (req, res) => {
    try {
        const batch = await Batch.findOne({ _id: req.params.id, is_deleted: false });
        if (!batch) {
            return res.status(404).json({ message: 'Batch not found' });
        }

        const updatedMetadata = updateDocumentMetadata(req, batch.metadata);
        
        const updatedBatch = await Batch.findByIdAndUpdate(
            req.params.id,
            {
                ...req.body,
                metadata: updatedMetadata
            },
            { new: true }
        );

        res.status(200).json(updatedBatch);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

export const deleteBatch = async (req, res) => {
    try {
        const batch = await Batch.findOne({ _id: req.params.id, is_deleted: false });
        if (!batch) {
            return res.status(404).json({ message: 'Batch not found' });
        }

        const updatedMetadata = updateDocumentMetadata(req, batch.metadata);
        
        await Batch.findByIdAndUpdate(req.params.id, {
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


