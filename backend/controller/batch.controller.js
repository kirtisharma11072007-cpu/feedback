import mongoose from "mongoose";

import Batch from "../models/Batch.model.js";
export const createBatch = async (req, res) => {
    try {
        const newBatch = new Batch(req.body);
        await newBatch.save();
        res.status(201).json(newBatch);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

export const getBatches = async (req, res) => {

    try {
        const { branchId } = req.query;
        let query = {};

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
        const batch = await Batch.findById(req.params.id);
        if (!batch) return res.status(404).json({ message: 'Batch not found' });
        res.status(200).json(batch);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }

}

export const updateBatch = async (req, res) => {
    try {
        const updatedBatch = await Batch.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        );
        if (!updatedBatch) {
            return res.status(404).json({ message: 'Batch not found' });
        }
        res.status(200).json(updatedBatch);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

export const deleteBatch = async (req, res) => {
    try {
        const deletedBatch = await Batch.findByIdAndDelete(req.params.id);
        if (!deletedBatch) {
            return res.status(404).json({ message: 'Batch not found' });
        }
        res.status(204).send();
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}


