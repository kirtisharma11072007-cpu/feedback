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
    // Add file validation
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    // Initialize results object
    const results = {
      success: [],
      errors: []
    };

    // Add file type validation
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

    // First pass: collect all values and their row numbers
    for (let rowIndex = 0; rowIndex < data.length; rowIndex++) {
      const row = data[rowIndex];
      const rowData = headers.reduce((obj, header, index) => {
        obj[header] = row[index];
        return obj;
      }, {});

      const rowNumber = rowIndex + 2; // Adding 2 to account for 1-based indexing and header row

      // Track each field's occurrences
      if (rowData.rollNumber) {
        if (duplicateTracker.rollNumber.has(rowData.rollNumber)) {
          duplicateTracker.rollNumber.get(rowData.rollNumber).push(rowNumber);
        } else {
          duplicateTracker.rollNumber.set(rowData.rollNumber, [rowNumber]);
        }
      }

      if (rowData.universityRollNumber) {
        if (duplicateTracker.universityRollNumber.has(rowData.universityRollNumber)) {
          duplicateTracker.universityRollNumber.get(rowData.universityRollNumber).push(rowNumber);
        } else {
          duplicateTracker.universityRollNumber.set(rowData.universityRollNumber, [rowNumber]);
        }
      }

      if (rowData.email) {
        if (duplicateTracker.email.has(rowData.email)) {
          duplicateTracker.email.get(rowData.email).push(rowNumber);
        } else {
          duplicateTracker.email.set(rowData.email, [rowNumber]);
        }
      }

      if (rowData.username) {
        if (duplicateTracker.username.has(rowData.username)) {
          duplicateTracker.username.get(rowData.username).push(rowNumber);
        } else {
          duplicateTracker.username.set(rowData.username, [rowNumber]);
        }
      }

      // Check for database duplicates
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
          message: `Student already exists in database with ${
            existingStudent.rollNumber || existingStudent.universityRollNumber
          }`
        });
      }
    }

    // Check for duplicates in the collected data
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

    // If duplicates found, reject the entire file with detailed information
    if (duplicates.length > 0) {
      return res.status(400).json({
        message: 'Duplicate entries found. The entire file has been rejected.',
        duplicates: duplicates.map(d => ({
          rows: d.rows,
          field: d.field,
          value: d.value,
          message: d.message
        })),
        summary: {
          totalDuplicates: duplicates.length,
          affectedRows: [...new Set(duplicates.flatMap(d => d.rows))].sort((a, b) => a - b)
        }
      });
    }

    const studentsToInsert = [];

    const mentorCache = new Map();

    for (let rowIndex = 0; rowIndex < data.length; rowIndex++) {
      try {
        const row = data[rowIndex];
        const rowData = headers.reduce((obj, header, index) => {
          obj[header] = row[index];
          return obj;
        }, {});

        const branch = await Branch.findOne({ name: { $regex: new RegExp(rowData.branch, 'i') } });
        const year = await Year.findOne({ name: { $regex: new RegExp(rowData.year, 'i') } });
        const division = await Division.findOne({ name: { $regex: new RegExp(rowData.division, 'i') } });
        const batch = await Batch.findOne({ name: { $regex: new RegExp(rowData.batch, 'i') } });
        
        // Update designation lookup
        const designationName = rowData.designation || 'student'; // Default to 'student' if not specified
        const designation = await Designation.findOne({ 
          name: { $regex: new RegExp(`^${designationName}$`, 'i') } 
        });
        if (!designation) {
          throw new Error(`Designation not found: ${designationName}`);
        }
        
        // Replace the existing mentor lookup code with this
        const mentor = await Teacher.findOne({ name: { $regex: new RegExp(rowData.mentor, 'i') } });
        if(!mentor) throw new Error(`Mentor not found: ${rowData.mentor}`);

        const mainSubjects = await Promise.all((rowData.mainSubjects || '').split(',')
          .map(name => name.trim())
          .filter(Boolean)
          .map(async name => {
            const subject = await Subject.findOne({ 
              name: { $regex: new RegExp(name, 'i') },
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
              name: { $regex: new RegExp(name, 'i') },
              type: 'elective'
            });
            if (!subject) throw new Error(`Elective subject not found: ${name}`);
            return { subject_id: subject._id, subject_name: subject.name };
          }));

        if (!branch) throw new Error(`Branch not found: ${rowData.branch}`);
        if (!year) throw new Error(`Year not found: ${rowData.year}`);
        if (!division) throw new Error(`Division not found: ${rowData.division}`);
        if (!batch) throw new Error(`Batch not found: ${rowData.batch}`);
        if(!mentor) throw new Error(`Mentor not found: ${mentorName}`);

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(rowData.password || 'password123', salt);

        const studentData = {
          firstName: rowData.firstName,
          surName: rowData.surName,
          email: rowData.email,
          mobileNumber: rowData.mobileNumber,
          rollNumber: rowData.rollNumber,
          universityRollNumber: rowData.universityRollNumber,
          username: rowData.username || `${rowData.rollNumber}`,
          branch_id: branch._id,
          year_id: year._id,
          division_id: division._id,
          batch_id: batch._id,
          designation_id: designation._id,
          mentor_id: mentor?._id || null,
          password: hashedPassword,
          subjects: {
            main: mainSubjects,
            elective: electiveSubjects
          },
          metadata: initializeMetadata(req),
          is_disabled: false,
          is_deleted: false
        };

        // Add optional fields
        const optionalFields = [
          'fatherName', 'motherName', 'fullName', 'dob', 'gender', 'age',
          'placeOfBirth', 'motherTongue', 'bloodGroup', 'nationality',
          'religion', 'caste', 'category', 'aadharNumber', 'panNumber',
          'alternateNumbers', 'fatherNumbers', 'motherNumbers',
          'fatherOccupation', 'motherOccupation', 'familyAnnualIncome',
          'permanentAddress', 'temporaryAddress', 'documentsComplete', 'remarks'
        ];

        optionalFields.forEach(field => {
          if (rowData[field] !== undefined) {
            studentData[field] = rowData[field];
          }
        });

        const student = new StudentRegistration(studentData);
        await student.validate();
        
        studentsToInsert.push(studentData);

      } catch (error) {
        results.errors.push({
          row: rowIndex, 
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

    // If all validations pass, insert all records
    try {
      await StudentRegistration.insertMany(studentsToInsert, { ordered: false });
      
      studentsToInsert.forEach(student => {
        results.success.push({
          row: student.rollNumber || student.universityRollNumber,
          status: 'Success'
        });
      });

      res.json({
        message: 'Import completed successfully',
        summary: {
          total: data.length,
          successful: results.success.length,
          failed: results.errors.length
        },
        results
      });
    } catch (error) {
      console.error('Bulk insert error:', error);
      res.status(500).json({
        message: 'Error importing students. No records were imported.',
        error: error.message
      });
    }

  } catch (error) {
    console.error('Import error:', error);
    res.status(500).json({
      message: 'Error importing students',
      error: error.message
    });
  }
});

export default router;