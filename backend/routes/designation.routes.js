import express from 'express';
import { 
  getAllDesignations, 
  createDesignation,
  updateDesignation,
  deleteDesignation
} from '../controller/designation.controller.js';
import authenticate from '../middleware/adminOnly.js';

const router = express.Router();

router.get('/', authenticate, getAllDesignations);
router.post('/', authenticate, createDesignation);
router.put('/:id', authenticate, updateDesignation);
router.delete('/:id', authenticate, deleteDesignation);

export default router;
