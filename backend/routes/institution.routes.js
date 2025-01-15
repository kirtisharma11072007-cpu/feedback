import express from 'express';
import {
getInstitutionDetails,
createInstitution
}
from '../controller/institution.controller.js';

const router = express.Router();

router.get('/', getInstitutionDetails);
router.post('/', createInstitution);

export default router;
