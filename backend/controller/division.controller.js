import mongoose from "mongoose";
import Division from "../models/Division.model.js";
import { initializeMetadata, updateDocumentMetadata } from './metadata.controller.js';

export const createDivision = async (req, res) => {
    try {
        if (!req.admin?.adminId) {
            return res.status(401).json({ message: 'User ID is required for metadata' });
        }
        const metadata = initializeMetadata(req);
        const newDivision = new Division({
            ...req.body,
            metadata,
            is_disabled: false,
            is_deleted: false
        });
        await newDivision.save();
        res.status(201).json(newDivision);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const getDivisions = async (req, res) => {
    try {
        const divisions = await Division.find({ is_deleted: false });
        res.status(200).json(divisions);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const getDivisionById = async (req, res) => {
    try {
        const division = await Division.findOne({ _id: req.params.id, is_deleted: false });
        if (!division) return res.status(404).json({ message: 'Division not found' });
        res.status(200).json(division);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const updateDivision = async (req, res) => {
    try {
        const division = await Division.findOne({ _id: req.params.id, is_deleted: false });
        if (!division) {
            return res.status(404).json({ message: 'Division not found' });
        }

        const updatedMetadata = updateDocumentMetadata(req, division.metadata);
        
        const updatedDivision = await Division.findByIdAndUpdate(
            req.params.id,
            {
                ...req.body,
                metadata: updatedMetadata
            },
            { new: true }
        );

        res.status(200).json(updatedDivision);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const deleteDivision = async (req, res) => {
    try {
        const division = await Division.findOne({ _id: req.params.id, is_deleted: false });
        if (!division) {
            return res.status(404).json({ message: 'Division not found' });
        }

        const updatedMetadata = updateDocumentMetadata(req, division.metadata);
        
        await Division.findByIdAndUpdate(req.params.id, {
            is_deleted: true,
            is_disabled: true,
            deletion_date: new Date(),
            metadata: updatedMetadata
        });

        res.status(204).send();
    } catch (err) {
        res.status (500).json({ error: err.message });
    }
};

