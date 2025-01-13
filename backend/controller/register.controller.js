import mongoose from "mongoose";

import { Student, Teacher } from "../models/Registers.model.js";

export const createRegister = async (req, res) => {
    try {
        const {
            name,
            rollNo,
            universityRollNo,
            subjects,
            batch_id,
            branch_id,
            division_id,
            year_id
        } = req.body;

        // Validate ObjectIds
        const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

        if (!isValidObjectId(batch_id) || !isValidObjectId(branch_id) ||
            !isValidObjectId(division_id) || !isValidObjectId(year_id)) {
            return res.status(400).json({ message: "Invalid IDs provided" });
        }

        // Validate subjects
        if (!subjects?.main || !Array.isArray(subjects.main)) {
            return res.status(400).json({ message: "Main subjects are required" });
        }

        const newStudent = new Student({
            name,
            rollNo,
            universityRollNo,
            subjects: {
                main: subjects.main.map(sub => ({
                    subject_id: new mongoose.Types.ObjectId(sub.subject_id),
                    subject_name: sub.subject_name
                })),
                elective: subjects.elective?.map(sub => ({
                    subject_id: new mongoose.Types.ObjectId(sub.subject_id),
                    subject_name: sub.subject_name
                })) || []
            },
            batch_id: new mongoose.Types.ObjectId(batch_id),
            branch_id: new mongoose.Types.ObjectId(branch_id),
            division_id: new mongoose.Types.ObjectId(division_id),
            year_id: new mongoose.Types.ObjectId(year_id)
        });

        await newStudent.save();
        res.status(201).json(newStudent);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const getRegisters = async (req, res) => {
    try {
        const teachers = await Teacher.find()
            .populate({
                path: "subject_ids",
                select: "name subjects_abbr",
            })
            .exec();
        res.json(teachers);
    } catch (error) {
        console.error("Error fetching teachers:", error);
        res
            .status(500)
            .json({ message: "Error fetching teachers", error: error.message });
    }
};

export const getRegisterById = async (req, res) => {
    try {
        const teacher = await Teacher.findById(req.params.id);
        if (!teacher) {
            return res.status(404).json({ error: "Teacher not found" });
        }
        res.status(200).json(teacher);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const updateRegister = async (req, res) => {
    try {
        const updatedTeacher = await Teacher.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        );
        if (!updatedTeacher) {
            return res.status(404).json({ error: "Teacher not found" });
        }
        res.status(200).json(updatedTeacher);

    } catch (error) {
        console.error("Error updating teacher:", error);
        res
            .status(500)
            .json({ message: "Error updating teacher", error: error.message });

    }
};

export const deleteRegister = async (req, res) => {
    try {
        const teacher = await Teacher.findByIdAndDelete(req.params.id);
        if (!teacher) {
            return res.status(404).json({ error: "Teacher not found" });
        }
        res.status(200).json({ message: "Teacher deleted successfully" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

