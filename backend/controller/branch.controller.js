import Branch from "../models/Branch.model.js";
import { initializeMetadata, updateDocumentMetadata } from './metadata.controller.js';

export const createBranch = async (req, res) => {
    try {
        if (!req.admin?.adminId) {
            return res.status(401).json({ message: 'User ID is required for metadata' });
        }

        const metadata = initializeMetadata(req);
        const newBranch = new Branch({
            ...req.body,
            metadata,
            is_disabled: false,
            is_deleted: false
        });
        await newBranch.save();
        res.status(201).json(newBranch);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const getBranches = async (req, res) => {
    try {
        const branches = await Branch.find({ is_deleted: false });
        res.status(200).json(branches);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const getBranchById = async (req, res) => {
    try {
        const branch = await Branch.findOne({ _id: req.params.id, is_deleted: false });
        if (!branch) return res.status(404).json({ message: 'Branch not found' });
        res.status(200).json(branch);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const updateBranch = async (req, res) => {
    try {
        const branch = await Branch.findOne({ _id: req.params.id, is_deleted: false });
        if (!branch) {
            return res.status(404).json({ message: 'Branch not found' });
        }

        const updatedMetadata = updateDocumentMetadata(req, branch.metadata);
        
        const updatedBranch = await Branch.findByIdAndUpdate(
            req.params.id,
            {
                ...req.body,
                metadata: updatedMetadata
            },
            { new: true }
        );

        res.status(200).json(updatedBranch);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const deleteBranch = async (req, res) => {
    try {
        const branch = await Branch.findOne({ _id: req.params.id, is_deleted: false });
        if (!branch) {
            return res.status(404).json({ message: 'Branch not found' });
        }

        const updatedMetadata = updateDocumentMetadata(req, branch.metadata);
        
        await Branch.findByIdAndUpdate(req.params.id, {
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

