import express from 'express';
import {
    createAllocation,
    getAllocations,
    getAllocationById,
    updateAllocation,
    deleteAllocation,
} from "../controller/allocation.controller.js"
const router = express.Router();

router.post('/', createAllocation);
router.get('/', getAllocations);
router.get('/:id', getAllocationById);
router.put('/:id', updateAllocation);
router.delete('/:id', deleteAllocation);

export default router;
