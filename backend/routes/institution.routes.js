import express from 'express';
import { getInstitutionDetails, updateInstitution, uploadLogo } from '../controller/institution.controller.js';
import authenticate from '../middleware/adminOnly.js';

const router = express.Router();

router.get('/', getInstitutionDetails);
router.put('/', authenticate, updateInstitution);
router.post('/', authenticate, updateInstitution);  // Add this line
router.post('/upload-logo', authenticate, uploadLogo);

export default router;
