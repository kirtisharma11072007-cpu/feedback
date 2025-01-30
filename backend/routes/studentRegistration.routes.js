import express from 'express';
import XLSX from 'xlsx';
import bcrypt from 'bcrypt';
import Branch from '../models/Branch.model.js';
import Year from '../models/Year.model.js';
import Division from '../models/Division.model.js';
import Batch from '../models/Batch.model.js';
import Subject from '../models/Subject.model.js';
import { Teacher } from '../models/Registers.model.js';
import Designation from '../models/Designation.model.js';
import { initializeMetadata } from '../controller/metadata.controller.js';
import { validateStudentRegistration } from '../middleware/validateStudent.js';
import {
    registerStudent,
    deleteStudentRegistration,
    checkUsername,
    getAllStudents,
    getStudentById,
    updateStudent
} from '../controller/studentRegistration.controller.js';
import authenticate from '../middleware/adminOnly.js';
import StudentRegistration from '../models/StudentRegistration.model.js';
import multer from 'multer';

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

const router = express.Router();

router.get('/', authenticate, getAllStudents);
router.get('/search', authenticate, async (req, res) => {
  try {
    const { 
      fullName, 
      rollNumber,
      universityRollNumber,
      branch_id, 
      year_id, 
      division_id, 
      batch_id, 
      page = 1, 
      limit = 10 
    } = req.query;
    
    const query = { is_deleted: { $ne: true } };

    // Add search conditions
    if (fullName) {
      query.$or = [
        { fullName: { $regex: new RegExp(fullName, 'i') } },
        { firstName: { $regex: new RegExp(fullName, 'i') } },
        { surName: { $regex: new RegExp(fullName, 'i') } }
      ];
    }
    if (rollNumber) query.rollNumber = { $regex: new RegExp(rollNumber, 'i') };
    if (universityRollNumber) query.universityRollNumber = { $regex: new RegExp(universityRollNumber, 'i') };
    if (branch_id) query.branch_id = branch_id;
    if (year_id) query.year_id = year_id;
    if (division_id) query.division_id = division_id;
    if (batch_id) query.batch_id = batch_id;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const students = await StudentRegistration
      .find(query)
      .populate('branch_id', 'name')
      .populate('year_id', 'name')
      .populate('division_id', 'name')
      .populate('batch_id', 'name')
      .populate({
        path: 'mentor_id',
        select: 'name designation_id',
        populate: { path: 'designation_id', select: 'name' }
      })
      .populate('designation_id', 'name')
      .select('-password')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ firstName: 1, surName: 1 });

    const total = await StudentRegistration.countDocuments(query);

    res.json({
      students,
      total,
      currentPage: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit))
    });

  } catch (error) {
    console.error('Error searching students:', error);    
    res.status(500).json({      
      message: 'Error searching students',      
      error: error.message
    });
  }
});

router.get('/:id', authenticate, getStudentById);
router.post('/register', authenticate, validateStudentRegistration, registerStudent);
router.put('/update/:id', authenticate, validateStudentRegistration, updateStudent);
router.delete('/:id', authenticate, deleteStudentRegistration);
router.get('/check-username/:username', checkUsername);

router.post('/import', authenticate, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const results = {
      success: [],
      errors: []
    };

    const allowedTypes = ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'];
    if (!allowedTypes.includes(req.file.mimetype)) {
      return res.status(400).json({ message: 'Invalid file type. Please upload an Excel file.' });
    }

    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
    
    const headers = data.shift();
    
    // Track duplicates with their locations
    const duplicateTracker = {
      rollNumber: new Map(),
      universityRollNumber: new Map(),
      email: new Map(),
      username: new Map()
    };

    const duplicates = [];

    // First pass - check for duplicates in the Excel file and database
    for (let rowIndex = 0; rowIndex < data.length; rowIndex++) {
      const row = data[rowIndex];
      const rowData = headers.reduce((obj, header, index) => {
        obj[header] = row[index] === undefined ? '' : row[index].toString().trim();
        return obj;
      }, {});

      const rowNumber = rowIndex + 2;

      // Skip empty rows
      if (Object.values(rowData).every(val => !val)) {
        continue;
      }

      // Check required fields first
      const requiredFields = ['rollNumber', 'universityRollNumber', 'batch', 'branch', 'year', 'division'];
      const missingFields = requiredFields.filter(field => !rowData[field]);
      if (missingFields.length > 0) {
        results.errors.push({
          row: rowNumber,
          error: `Missing required fields: ${missingFields.join(', ')}`
        });
        continue;
      }

      ['rollNumber', 'universityRollNumber', 'email', 'username'].forEach(field => {
        if (rowData[field] && rowData[field].trim()) {
          if (duplicateTracker[field].has(rowData[field])) {
            duplicateTracker[field].get(rowData[field]).push(rowNumber);
          } else {
            duplicateTracker[field].set(rowData[field], [rowNumber]);
          }
        }
      });

      try {
        // Validate batch existence
        const batch = await Batch.findOne({ 
          name: { $regex: new RegExp(`^${rowData.batch}$`, 'i') },
          is_deleted: false
        });
        
        if (!batch) {
          results.errors.push({
            row: rowNumber,
            error: `Batch not found: ${rowData.batch}`
          });
          continue;
        }

        // Check for existing student in database
        const existingStudent = await StudentRegistration.findOne({
          $or: [
            { rollNumber: rowData.rollNumber },
            { universityRollNumber: rowData.universityRollNumber },
            { email: rowData.email },
            { username: rowData.username }
          ],
          is_deleted: { $ne: true }
        });

        if (existingStudent) {
          duplicates.push({
            rows: [rowNumber],
            field: 'database',
            value: rowData.rollNumber || rowData.universityRollNumber,
            message: `Student already exists with ${existingStudent.rollNumber || existingStudent.universityRollNumber}`
          });
        }
      } catch (error) {
        results.errors.push({
          row: rowNumber,
          error: `Error validating row: ${error.message}`
        });
      }
    }

    // Check for duplicates within the file
    for (const [field, tracker] of Object.entries(duplicateTracker)) {
      for (const [value, rows] of tracker) {
        if (rows.length > 1) {
          duplicates.push({
            rows: rows,
            field: field,
            value: value,
            message: `Duplicate ${field} found in rows: ${rows.join(', ')}`
          });
        }
      }
    }

    if (duplicates.length > 0) {
      return res.status(400).json({
        message: 'Duplicate entries found. The entire file has been rejected.',
        duplicates: duplicates,
        summary: {
          totalDuplicates: duplicates.length,
          affectedRows: [...new Set(duplicates.flatMap(d => d.rows))].sort((a, b) => a - b)
        }
      });
    }

    if (results.errors.length > 0) {
      return res.status(400).json({
        message: 'Validation failed. No records were imported.',
        errors: results.errors
      });
    }

    const studentsToInsert = [];

    for (let rowIndex = 0; rowIndex < data.length; rowIndex++) {
      try {
        const row = data[rowIndex];
        const rowData = headers.reduce((obj, header, index) => {
          obj[header] = row[index] === undefined ? '' : row[index].toString().trim();
          return obj;
        }, {});

        const branch = await Branch.findOne({ name: { $regex: new RegExp(`^${rowData.branch}$`, 'i') } });
        const year = await Year.findOne({ name: { $regex: new RegExp(`^${rowData.year}$`, 'i') } });
        const division = await Division.findOne({ name: { $regex: new RegExp(`^${rowData.division}$`, 'i') } });
        const batch = await Batch.findOne({ name: { $regex: new RegExp(`^${rowData.batch}$`, 'i') } });
        const designation = await Designation.findOne({ name: { $regex: new RegExp(`^${rowData.designation}$`, 'i') } });
        const mentor = rowData.mentor ? await Teacher.findOne({ name: { $regex: new RegExp(`^${rowData.mentor}$`, 'i') } }) : null;

        const mainSubjects = await Promise.all((rowData.mainSubjects || '').split(',')
          .map(name => name.trim())
          .filter(Boolean)
          .map(async name => {
            const subject = await Subject.findOne({ 
              name: { $regex: new RegExp(`^${name}$`, 'i') },
              type: 'main'
            });
            if (!subject) throw new Error(`Main subject not found: ${name}`);
            return { subject_id: subject._id, subject_name: subject.name };
          }));

        const electiveSubjects = await Promise.all((rowData.electiveSubjects || '').split(',')
          .map(name => name.trim())
          .filter(Boolean)
          .map(async name => {
            const subject = await Subject.findOne({ 
              name: { $regex: new RegExp(`^${name}$`, 'i') },
              type: 'elective'
            });
            if (!subject) throw new Error(`Elective subject not found: ${name}`);
            return { subject_id: subject._id, subject_name: subject.name };
          }));

        if (!batch) throw new Error(`Batch not found: ${rowData.batch}`);
        if (!branch) throw new Error(`Branch not found: ${rowData.branch}`);
        if (!year) throw new Error(`Year not found: ${rowData.year}`);
        if (!division) throw new Error(`Division not found: ${rowData.division}`);
        if (!batch) throw new Error(`Batch not found: ${rowData.batch}`);
        if (!designation) throw new Error(`Designation not found: ${rowData.designation}`);
        if (rowData.mentor && !mentor) throw new Error(`Mentor not found: ${rowData.mentor}`);

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(rowData.password || 'password123', salt);

        // Convert string arrays
        const arrayFields = ['alternateNumbers', 'fatherNumbers', 'motherNumbers'];
        arrayFields.forEach(field => {
          if (rowData[field]) {
            rowData[field] = rowData[field].split(',').map(item => item.trim()).filter(Boolean);
          } else {
            rowData[field] = [];
          }
        });

        // Convert DOB to proper date format if provided
        if (rowData.dob) {
          rowData.dob = new Date(rowData.dob);
        }

        // Convert numeric fields
        if (rowData.age) rowData.age = parseInt(rowData.age) || null;
        if (rowData.familyAnnualIncome) rowData.familyAnnualIncome = parseFloat(rowData.familyAnnualIncome) || null;

        const studentData = {
          firstName: rowData.firstName,
          surName: rowData.surName,
          fatherName: rowData.fatherName,
          motherName: rowData.motherName,
          fullName: rowData.fullName,
          dob: rowData.dob,
          gender: rowData.gender,
          age: rowData.age,
          placeOfBirth: rowData.placeOfBirth,
          motherTongue: rowData.motherTongue,
          bloodGroup: rowData.bloodGroup,
          nationality: rowData.nationality,
          religion: rowData.religion,
          caste: rowData.caste,
          category: rowData.category,
          aadharNumber: rowData.aadharNumber,
          panNumber: rowData.panNumber,
          mobileNumber: rowData.mobileNumber,
          alternateNumbers: rowData.alternateNumbers,
          fatherNumbers: rowData.fatherNumbers,
          motherNumbers: rowData.motherNumbers,
          email: rowData.email,
          fatherOccupation: rowData.fatherOccupation,
          motherOccupation: rowData.motherOccupation,
          familyAnnualIncome: rowData.familyAnnualIncome,
          permanentAddress: rowData.permanentAddress,
          temporaryAddress: rowData.temporaryAddress,
          mentor_id: mentor?._id,
          universityRollNumber: rowData.universityRollNumber,
          universityAdditionalNumber: rowData.universityAdditionalNumber,
          rollNumber: rowData.rollNumber,
          branch_id: branch._id,
          year_id: year._id,
          batch_id: batch._id,
          division_id: division._id,
          designation_id: designation._id,
          username: rowData.username,
          password: hashedPassword,
          smsNumber: [rowData.mobileNumber], // Set SMS number from mobile number
          subjects: {
            main: mainSubjects,
            elective: electiveSubjects
          },
          documentsComplete: rowData.documentsComplete || 'pending',
          remarks: rowData.remarks,
          metadata: initializeMetadata(req),
          is_disabled: false,
          is_deleted: false
        };

        // Validate the complete student data
        const student = new StudentRegistration(studentData);
        await student.validate();
        
        studentsToInsert.push(studentData);

      } catch (error) {
        results.errors.push({
          row: rowIndex + 2,
          error: error.message
        });
      }
    }

    if (results.errors.length > 0) {
      return res.status(400).json({
        message: 'Validation failed. No records were imported.',
        errors: results.errors
      });
    }

    await StudentRegistration.insertMany(studentsToInsert, { ordered: false });

    res.json({
      message: 'Import completed successfully',
      summary: {
        total: data.length,
        successful: studentsToInsert.length,
        failed: results.errors.length
      }
    });

  } catch (error) {
    console.error('Import error:', error);
    res.status(500).json({
      message: 'Error importing students',
      error: error.message
    });
  }
});

export default router;