import express from 'express';
import mongoose from 'mongoose';
import Allocation from '../models/Allocation.model.js';
import authenticate, { adminOnly } from '../middleware/adminOnly.js';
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

router.get('/anonymous', async (req, res) => {
    try {
        const { branch_id, year_id, division_id, batch_id } = req.query;
        console.log('Original query params:', { branch_id, year_id, division_id, batch_id });

        const query = {
            is_deleted: false,
            branch_id: mongoose.Types.ObjectId.isValid(branch_id) ? new mongoose.Types.ObjectId(branch_id) : null,
            year_id: mongoose.Types.ObjectId.isValid(year_id) ? new mongoose.Types.ObjectId(year_id) : null,
            division_id: mongoose.Types.ObjectId.isValid(division_id) ? new mongoose.Types.ObjectId(division_id) : null
        };

        Object.keys(query).forEach(key => query[key] === null && delete query[key]);

        if (mongoose.Types.ObjectId.isValid(batch_id)) {
            query.$or = [
                { category: 'Theory' },
                {
                    $and: [
                        { category: 'Practical' },
                        { batch_id: new mongoose.Types.ObjectId(batch_id) }
                    ]
                }
            ];
        } else {
            query.category = 'Theory';
        }

        console.log('Final MongoDB query:', JSON.stringify(query, null, 2));

        const allocations = await Allocation.find(query)
            .populate('subject_id', 'name subject_code category')
            .populate('register_ids', 'firstName surName fullName displayName email')
            .populate('branch_id', 'name')
            .populate('year_id', 'name')
            .populate('division_id', 'name')
            .populate('batch_id', 'name')
            .lean();

        console.log(`Found ${allocations.length} allocations before processing`);

        // Process and validate allocations
        const processedAllocations = allocations
            .filter(allocation => allocation && allocation.register_ids && allocation.subject_id)
            .map(allocation => ({
                ...allocation,
                register_ids: {
                    _id: allocation.register_ids._id,
                    displayName: allocation.register_ids.displayName ||
                        allocation.register_ids.fullName ||
                        `${allocation.register_ids.firstName || ''} ${allocation.register_ids.surName || ''}`.trim() ||
                        allocation.register_ids.email ||
                        'Unknown Faculty'
                }
            }));

        console.log(`Returning ${processedAllocations.length} processed allocations`);
        if (processedAllocations.length > 0) {
            console.log('Sample allocation:', processedAllocations[0]);
        }

        res.json(processedAllocations);

    } catch (error) {
        console.error('Error in anonymous allocations:', error);
        res.status(500).json({
            message: 'Error fetching allocations',
            error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
        });
    }
});

router.use(authenticate);

router.get('/', getAllocations);
router.get('/:id', getAllocationById);

router.post('/', [adminOnly, validateAllocation], createAllocation);
router.put('/:id', [adminOnly], updateAllocation);
router.delete('/:id', [adminOnly], deleteAllocation);


router.get('/student/:id', async (req, res) => {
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

router.get('/student/:id/allocations', async (req, res) => {
    try {
        const student = await Registers.findById(req.params.id).lean();

        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }

        if (req.admin.role === 'student' && req.admin.adminId !== req.params.id) {
            return res.status(403).json({ message: 'Access denied' });
        }

        const Allocation = mongoose.model('Allocation');

        let query = {
            is_deleted: false,
            branch_id: student.branch_id,
            year_id: student.year_id,
            division_id: student.division_id
        };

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
            .populate('register_ids', 'firstName surName fullName name')
            .populate('batch_id', 'name')
            .populate('division_id', 'name')
            .populate('year_id', 'name')
            .lean();

        res.status(200).json(allocations);
    } catch (error) {
        console.error('Error fetching student allocations:', error);
        res.status(500).json({
            message: 'Error fetching allocations',
        });
    }
});


export default router;

