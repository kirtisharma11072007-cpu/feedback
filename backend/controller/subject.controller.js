import mongoose from "mongoose";

import Subject from "../models/Subject.model.js";

export const createSubject = async (req, res) => {
  try {
    const newSubject = new Subject(req.body);
    await newSubject.save();
    res.status(201).json(newSubject);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getSubjects = async (req, res) => {
  try {
    const subjects = await Subject.find({});
    if (!subjects || subjects.length === 0) {
      return res.status(404).json({ message: "No subjects found." });
    }
    res.json(subjects);
  } catch (error) {
    res.status(500).json({ message: "Error fetching subjects." });
  }
};

export const getSubjectById = async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.id);
    if (!subject) return res.status(404).json({ message: "Subject not found" });
    res.status(200).json(subject);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updateSubject = async (req, res) => {
  try {
    const updatedSubject = await Subject.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    res.status(200).json(updatedSubject);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteSubject = async (req, res) => {
  try {
    await Subject.findByIdAndDelete(req.params.id);
    res.status(204).json({ message: "Subject deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
