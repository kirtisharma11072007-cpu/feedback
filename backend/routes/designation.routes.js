import express from 'express';
import { getAllDesignations, createDesignation } from '../controller/designation.controller.js';
import authenticate from '../middleware/adminOnly.js';

const router = express.Router();

router.get('/', authenticate, getAllDesignations);
router.post('/', authenticate, createDesignation);

export default router;
