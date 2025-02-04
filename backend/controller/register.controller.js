import mongoose from "mongoose";
import { Student, Teacher } from "../models/Registers.model.js";
import { initializeMetadata, updateDocumentMetadata } from "./metadata.controller.js";
import Designation from "../models/Designation.model.js"
import bcrypt from 'bcrypt';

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

        const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

        if (!isValidObjectId(batch_id) || !isValidObjectId(branch_id) ||
            !isValidObjectId(division_id) || !isValidObjectId(year_id)) {
            return res.status(400).json({ message: "Invalid IDs provided" });
        }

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
            year_id: new mongoose.Types.ObjectId(year_id),
            is_disabled: false,
            is_deleted: false
        });

        await newStudent.save();
        res.status(201).json(newStudent);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const createTeacher = async (req, res) => {
  try {
    if (!req.admin?.adminId) {
      return res.status(401).json({ message: 'User ID is required for metadata' });
    }

    const {
      name,
      email,
      password,
      dateOfBirth,
      mobileNumber,
      department,
      comment,
      subject_ids
    } = req.body;

    // Validate required fields
    if (!name || !email || !password || !dateOfBirth || !mobileNumber || !department) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const facultyDesignation = await Designation.findOne({
      name: "Faculty",
      is_deleted: false,
      is_disabled: false
    });

    if (!facultyDesignation) {
      return res.status(500).json({ message: 'Faculty designation not found in system' });
    }

    const metadata = initializeMetadata(req);

    const newTeacher = new Teacher({
      name,
      email,
      password,
      dateOfBirth,
      mobileNumber,
      department,
      comment,
      subject_ids: subject_ids.map(id => new mongoose.Types.ObjectId(id)),
      designation_id: facultyDesignation._id, // Use faculty designation
      metadata,
      is_disabled: false,
      is_deleted: false
    });

    await newTeacher.save();

    const populatedTeacher = await Teacher.findById(newTeacher._id)
      .populate('subject_ids', 'name subjects_abbr')
      .populate('designation_id', 'name');

    return res.status(201).json(populatedTeacher);

  } catch (err) {
    console.error('Error in createTeacher:', err);
    return res.status(500).json({ 
      message: 'Error creating teacher', 
      error: err.message || 'Internal server error'
    });
  }
};

export const getRegisters = async (req, res) => {
    try {
        const teachers = await Teacher.find({ is_deleted: false })
            .populate('subject_ids', 'name subjects_abbr')
            .populate('designation_id', 'name')
            .exec();
        res.json(teachers);
    } catch (error) {
        console.error("Error fetching teachers:", error);
        res.status(500).json({ message: "Error fetching teachers", error: error.message });
    }
};

export const getRegisterById = async (req, res) => {
    try {
        const teacher = await Teacher.findById(req.params.id)
            .populate('subject_ids', 'name subjects_abbr')
            .populate('designation_id', 'name');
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
        const teacher = await Teacher.findById(req.params.id);
        if (!teacher) {
            return res.status(404).json({ error: "Teacher not found" });
        }

        const {
            name,
            email,
            dateOfBirth,
            mobileNumber,
            department,
            subject_ids,
            password
        } = req.body;

        if (!name?.trim() || !email?.trim() || !dateOfBirth || !mobileNumber?.trim() || !department?.trim()) {
            return res.status(400).json({ message: 'Missing required fields' });
        }

        // Prepare update data
        const updateData = {
            ...req.body,
            password: undefined, // Remove password from spread
            ...updateDocumentMetadata(req, teacher.metadata)
        };

        // Only hash and update password if it's provided
        if (password?.trim()) {
            const salt = await bcrypt.genSalt(10);
            updateData.password = await bcrypt.hash(password, salt);
        }

        const updatedTeacher = await Teacher.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true }
        )
        .populate('subject_ids', 'name subjects_abbr')
        .populate('designation_id', 'name');

        res.status(200).json(updatedTeacher);
    } catch (error) {
        res.status(500).json({ message: "Error updating teacher", error: error.message });
    }
};

export const deleteRegister = async (req, res) => {
    try {
        const teacher = await Teacher.findById(req.params.id);
        if (!teacher) {
            return res.status(404).json({ error: "Teacher not found" });
        }

        const updateData = {
            is_deleted: true,
            deletion_date: new Date(),
            ...updateDocumentMetadata(req, teacher.metadata)
        };

        await Teacher.findByIdAndUpdate(req.params.id, updateData);
        res.status(200).json({ message: "Teacher deleted successfully" });
    } catch (err) {
        res.status (500).json({ error: err.message });
    }
};

export const updateStudentSubjects = async (req, res) => {
  try {
    const { id } = req.params;
    const { subjects } = req.body;
    
    const updatedStudent = await Student.findByIdAndUpdate(
      id,
      { $set: { subjects } },
      { new: true }
    );
    
    if (!updatedStudent) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    res.json(updatedStudent);
  } catch (error) {
    console.error('Error updating student subjects:', error);
    res.status(500).json({ message: 'Error updating student subjects' });
  }
};

