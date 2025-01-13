import mongoose from "mongoose";
import Year from "../models/Year.model.js";

export const createYear = async (req, res) => {
    try {
        const newYear = new Year(req.body);
        await newYear.save();
        res.status(201).json(newYear);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const getYears = async (req, res) => {
    try {
        const years = await Year.find();
        res.status(200).json(years);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const getYearById = async (req, res) => {
    try {
        const year = await Year.findById(req.params.id);
        if (!year) return res.status(404).json({ message: 'Year not found' });
        res.status(200).json(year);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const updateYear = async (req, res) => {
    try {
        const updatedYear = await Year.findByIdAndUpdate(req.params.id, req.body, { new: true });
        res.status(200).json(updatedYear);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const deleteYear = async (req, res) => {
    try {
        await Year.findByIdAndDelete(req.params.id);
        res.status(204).json({ message: 'Year deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

