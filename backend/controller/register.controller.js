import mongoose from "mongoose";
import { updateDocumentMetadata } from "./metadata.controller.js";
import Designation from "../models/Designation.model.js"
import bcrypt from 'bcrypt';
import jwt from "jsonwebtoken";
import Register from '../models/Registers.model.js';
import { createMetadataObject, extractRequestMetadata } from '../utils/metadata.utils.js';
import Registers from '../models/Registers.model.js';

export const createRegister = async (req, res) => {
  try {
    const { name, rollNo, universityRollNo, batch_id, branch_id, division_id, year_id, subjects } = req.body;

    // Find student designation
    const studentDesignation = await Designation.findOne({ name: 'Student' });
    if (!studentDesignation) {
      return res.status(400).json({ message: 'Student designation not found' });
    }

    const registerData = {
      name,
      rollNo,
      universityRollNo,
      subjects,
      batch_id,
      branch_id,
      division_id,
      year_id,
      designation_id: studentDesignation._id,
      role: 'student',
      metadata: {
        created: {
          date: new Date(),
          ip: req.ip,
          browser_name: req.headers['user-agent']
        }
      },
      is_disabled: false,
      is_deleted: false
    };

    const register = new Register(registerData);
    await register.save();

    res.status(201).json(register);
  } catch (error) {
    console.error('Error in createRegister:', error);
    res.status(500).json({ message: error.message });
  }
};

export const createTeacher = async (req, res) => {
  try {
    const { ip, browser_name, user_id } = extractRequestMetadata(req);
    const metadata = {
      created: createMetadataObject(user_id, ip, browser_name)
    };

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

    if (!name || !email || !password || !dateOfBirth || !mobileNumber || !department) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const facultyDesignation = await Designation.findOne({
      name: "Faculty",
      is_deleted: false,
      is_disabled: false
    });

    if (!facultyDesignation) {
      return res.status(404).json({ message: 'Faculty designation not found' });
    }

    const newTeacher = new Register({
      name,
      email,
      password,
      dateOfBirth,
      mobileNumber,
      department,
      comment,
      subject_ids: subject_ids?.map(id => new mongoose.Types.ObjectId(id)),
      designation_id: facultyDesignation._id,
      metadata,
      is_disabled: false,
      is_deleted: false
    });

    await newTeacher.save();

    const populatedTeacher = await Register.findById(newTeacher._id)
      .populate('subject_ids', 'name subjects_abbr')
      .populate('designation_id', 'name');

    return res.status(201).json(populatedTeacher);

  } catch (err) {
    console.error('Error in createTeacher:', err);
    return res.status(500).json({ 
      message: 'Error creating teacher', 
      error: err.message 
    });
  }
};

export const getRegisters = async (req, res) => {
  try {
    const { designation_id } = req.query;
    const query = { is_deleted: false };
    
    if (designation_id) {
      query.designation_id = designation_id;
    }

    const registers = await Register.find(query)
      .populate('designation_id', 'name')
      .populate('branch_id', 'name')
      .populate('year_id', 'name')
      .populate('division_id', 'name')
      .populate('batch_id', 'name')
      .populate('subject_ids', 'name');

    res.json(registers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getTeachers = async (req, res) => {
  try {
    const facultyDesignation = await Designation.findOne({ 
      name: "Faculty",
      is_deleted: false 
    });

    if (!facultyDesignation) {
      return res.status(404).json({
        message: 'Faculty designation not found'
      });
    }

    const teachers = await Register.find({
      designation_id: facultyDesignation._id,
      is_deleted: false,
      is_disabled: false
    })
    .populate('designation_id', 'name')
    .populate({
      path: 'subject_ids',
      select: 'name subjects_abbr'
    })
    .select('name designation_id email department subject_ids mobileNumber dateOfBirth comment');

    if (!teachers) {
      return res.json([]);
    }

    res.json(teachers);
  } catch (error) {
    console.error('Error fetching teachers:', error);
    res.status(500).json({
      message: 'Error fetching teachers',
      error: error.message
    });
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
        const teacher = await Registers.findById(req.params.id);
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
            subject_ids: subject_ids?.map(id => new mongoose.Types.ObjectId(id)), // Add this line
            password: undefined, // Remove password from spread
            ...updateDocumentMetadata(req, teacher.metadata)
        };

        // Only hash and update password if it's provided
        if (password?.trim()) {
            const salt = await bcrypt.genSalt(10);
            updateData.password = await bcrypt.hash(password, salt);
        }

        const updatedTeacher = await Registers.findByIdAndUpdate(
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
        const teacher = await Register.findById(req.params.id);
        if (!teacher) {
            return res.status(404).json({ error: "Teacher not found" });
        }

        const updateData = {
            is_deleted: true,
            deletion_date: new Date(),
            ...updateDocumentMetadata(req, teacher.metadata)
        };

        await Register.findByIdAndUpdate(req.params.id, updateData);
        res.status(200).json({ message: "Teacher deleted successfully" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

export const updateStudentSubjects = async (req, res) => {
  try {
    const { id } = req.params;
    const { subjects } = req.body;
    
    const updatedStudent = await Register.findByIdAndUpdate(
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

export const getByDesignation = async (req, res) => {
  try {
    const { designation } = req.query;
    const designationDoc = await Designation.findOne({ name: designation });
    
    if (!designationDoc) {
      return res.status(404).json({ message: 'Designation not found' });
    }

    const users = await Register.find({ 
      designation_id: designationDoc._id,
      is_deleted: false 
    }).populate([
      'designation_id',
      'branch_id',
      'year_id',
      'division_id',
      'batch_id',
      'subject_ids'
    ]);

    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await Register.findOne({ email })
      .populate('designation_id', 'name')
      .select('+password');

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const role = user.designation_id.name.toLowerCase() === 'faculty' ? 'faculty' : 'admin';
    const token = jwt.sign(
      { 
        adminId: user._id,
        designation_id: user.designation_id,
        role: role 
      },
      process.env.JWT_SECRET,
      { expiresIn: "6h" }
    );

    res.json({ 
      token, 
      role,
      email: user.email,
      designation: user.designation_id.name,
      userId: user._id,
      message: "Login successful" 
    });
  } catch (error) {
    console.error("Error during login:", error);
    res.status(500).json({ message: "Server error" });
  }
}

export const changePassword = async (req, res) => {
  const { oldPassword, newPassword } = req.body;
  const adminId = req.admin.adminId;

  try {
    console.log('Attempting password change for adminId:', adminId);

    if (!adminId) {
      console.log('No adminId found in request');
      return res.status(400).json({ message: "Invalid admin ID" });
    }

    if (!oldPassword || !newPassword) {
      return res.status(400).json({ message: "Both old and new passwords are required" });
    }

    if (newPassword.length < 6 || newPassword.length > 12) {
      return res.status(400).json({
        message: "Password must be between 6 and 12 characters",
      });
    }

    const admin = await Register.findById(adminId);
    console.log('Admin found:', admin ? 'Yes' : 'No');

    if (!admin) {
      return res.status(404).json({ message: "Admin not found" });
    }

    const isMatch = await bcrypt.compare(oldPassword, admin.password);
    console.log('Password match:', isMatch ? 'Yes' : 'No');

    if (!isMatch) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    admin.password = hashedPassword;
    await admin.save();

    console.log('Password updated successfully');
    res.json({ message: "Password updated successfully" });
  } catch (error) {
    console.error("Error in changePassword:", error);
    res.status(500).json({ 
      message: "Server error", 
      error: process.env.NODE_ENV === 'development' ? error.message : undefined 
    });
  }
};



