import express from 'express';
import { validateStudentRegistration } from '../middleware/validateStudent.js';
import {
    registerStudent,
    updateStudentRegistration,
    deleteStudentRegistration,
    checkUsername,
    getAllStudents
} from '../controller/studentRegistration.controller.js';
import authenticate from '../middleware/adminOnly.js';
import StudentRegistration from '../models/StudentRegistration.model.js';

const router = express.Router();

router.get('/check-username/:username', checkUsername);

router.get('/', authenticate, getAllStudents);
router.post('/register', authenticate, validateStudentRegistration, registerStudent);
router.delete('/:id', authenticate, deleteStudentRegistration);
router.put('/:id', authenticate, validateStudentRegistration, updateStudentRegistration);
router.delete('/:id', authenticate, deleteStudentRegistration);

router.get('/search', authenticate, async (req, res) => {
  try {
    const { fullName, branch_id, year_id, division_id, batch_id, page = 1, limit = 10 } = req.query;
    
    const query = { 
      is_deleted: { $ne: true }
    };

    if (fullName) {
      query.$or = [
        { firstName: { $regex: new RegExp(fullName, 'i') } },
        { surName: { $regex: new RegExp(fullName, 'i') } }
      ];
    }
    if (branch_id) query.branch_id = branch_id;
    if (year_id) query.year_id = year_id;
    if (division_id) query.division_id = division_id;
    if (batch_id) query.batch_id = batch_id;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [students, total] = await Promise.all([
      StudentRegistration
        .find(query)
        .populate('branch_id', 'name')
        .populate('year_id', 'name')
        .populate('division_id', 'name')
        .populate('batch_id', 'name')
        .select('-password')
        .skip(skip)
        .limit(parseInt(limit))
        .sort({ firstName: 1, surName: 1 }),
      StudentRegistration.countDocuments(query)
    ]);

    res.json({
      students,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit))
    });

  } catch (error) {
    console.error('Error searching students:', error);    res.status(500).json({      message: 'Error searching students',      error: error.message
    });
  }
});


export default router;