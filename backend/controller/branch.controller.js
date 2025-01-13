import mongoose from "mongoose";

import Branch from "../models/Branch.model.js";

export const createBranch = async (req, res) => {
    try {
        const newBranch = new Branch(req.body);
        await newBranch.save();
        res.status(201).json(newBranch);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const getBranches = async (req, res) => {
    try {
        const branches = await Branch.find();
        res.status(200).json(branches);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const getBranchById = async (req, res) => {
    try {
        const branch = await Branch.findById(req.params.id);
        if (!branch) return res.status(404).json({ message: 'Branch not found' });
        res.status(200).json(branch);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const updateBranch = async (req, res) => {
    try {
        const updatedBranch = await Branch.findByIdAndUpdate(req.params.id, req.body, { new: true });
        res.status(200).json(updatedBranch);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const deleteBranch = async (req, res) => {
    try {
        await Branch.findByIdAndDelete(req.params.id);
        res.status(204).json({ message: 'Branch deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

