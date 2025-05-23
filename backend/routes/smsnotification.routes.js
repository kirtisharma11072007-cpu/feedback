import express from 'express';
import { getTodayAbsentees, sendAbsenteesSMS } from '../controller/smsNotification.controller.js';
import authenticate, { adminOnly, facultyAndAdmin } from '../middleware/adminOnly.js';

const router = express.Router();

router.get('/today-absentees', [authenticate, facultyAndAdmin], getTodayAbsentees);
router.post('/send-absentee-sms', [authenticate, facultyAndAdmin], sendAbsenteesSMS);

export default router;
