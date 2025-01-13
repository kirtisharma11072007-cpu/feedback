import mongoose from "mongoose";

import Division from "../models/Division.model.js";

export const getDivisions = async (req, res) => {
    try {
        const divisions = await Division.find();
        res.status(200).json(divisions);
    } catch (err) {
        res.status(500).json({ message: 'Error fetching divisions', error: err });
    }
};

export const createDivision = async (req, res) => {
    const { name } = req.body;  // Extract name from request body

    const newDivision = new Division({ name });

    try {
        const savedDivision = await newDivision.save();
        res.status(201).json(savedDivision);
    } catch (err) {
        res.status(500).json({ message: 'Error saving division', error: err });
    }
};

export const getDivisionById = async (req, res) => {
    try {
        const division = await Division.findById(req.params.id);
        if (!division) return res.status(404).json({ message: 'Division not found' });
        res.status(200).json(division);
    } catch (err) {
        res.status(500).json({ message: 'Error fetching division', error: err });
    }
};

export const updateDivision = async (req, res) => {
    try {
        const updatedDivision = await Division.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!updatedDivision) return res.status(404).json({ message: 'Division not found' });
        res.status(200).json(updatedDivision);
    } catch (err) {
        res.status(500).json({ message: 'Error updating division', error: err });
    }
};

export const deleteDivision = async (req, res) => {
    try {
        const deletedDivision = await Division.findByIdAndDelete(req.params.id);
        if (!deletedDivision) return res.status(404).json({ message: 'Division not found' });
        res.status(204).json({ message: 'Division deleted' });
    } catch (err) {
        res.status(500).json({ message: 'Error deleting division', error: err });
    }
};

