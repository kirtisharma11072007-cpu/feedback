import express from 'express';
import mongoose from 'mongoose';
import authenticate from '../middleware/adminOnly.js';
import { validateAllocation } from '../middleware/validateAllocation.js';
import {
    createAllocation,
    getAllocations,
    getAllocationById,
    updateAllocation,
    deleteAllocation
} from '../controller/allocation.controller.js';
import Registers from '../models/Registers.model.js';

const router = express.Router();

router.post('/', [authenticate, validateAllocation], createAllocation);
router.get('/', authenticate, getAllocations);
router.get('/:id', authenticate, getAllocationById);
router.put('/:id', authenticate, updateAllocation);
router.delete('/:id', authenticate, deleteAllocation);

router.get('/student/:id', authenticate, async (req, res) => {
    try {
        const student = await Registers.findById(req.params.id)
            .populate('branch_id', 'name')
            .populate('year_id', 'name')
            .populate('division_id', 'name')
            .populate('batch_id', 'name')
            .lean();

        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }

        // Verify the logged-in user is accessing their own data
        if (req.admin.role === 'student' && req.admin.adminId !== req.params.id) {
            return res.status(403).json({ message: 'Access denied' });
        }

        res.status(200).json(student);
    } catch (error) {
        console.error('Error fetching student details:', error);
        res.status(500).json({
            message: 'Error fetching student details',
            error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
        });
    }
});

// Get allocations for a specific student
router.get('/student/:id/allocations', authenticate, async (req, res) => {
    try {
        const student = await Registers.findById(req.params.id).lean();
        
        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }

        // Verify the logged-in user is accessing their own data
        if (req.admin.role === 'student' && req.admin.adminId !== req.params.id) {
            return res.status(403).json({ message: 'Access denied' });
        }

        const Allocation = mongoose.model('Allocation');
        
        // Build query based on student's academic details
        let query = {
            is_deleted: false,
            branch_id: student.branch_id,
            year_id: student.year_id,
            division_id: student.division_id
        };

        // Include batch-specific and non-batch allocations if student has a batch
        if (student.batch_id) {
            query.$or = [
                { batch_id: student.batch_id },
                { batch_id: { $exists: false } },
                { batch_id: null }
            ];
        }

        const allocations = await Allocation.find(query)
            .populate('branch_id', 'name')
            .populate('subject_id', 'name')
            .populate('register_ids', 'name')
            .populate('batch_id', 'name')
            .populate('division_id', 'name')
            .populate('year_id', 'name')
            .lean();

        res.status(200).json(allocations);
    } catch (error) {
        console.error('Error fetching student allocations:', error);
        res.status(500).json({
            message: 'Error fetching allocations',
            error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
        });
    }
});

export default router;