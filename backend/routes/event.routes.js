import express from 'express';
import { getEvents, createEvent, updateEvent, deleteEvent } from '../controller/event.controller.js';
import authenticate, { adminOnly } from '../middleware/adminOnly.js';

const router = express.Router();

router.get('/', getEvents);
router.post('/', authenticate, adminOnly, createEvent);
router.put('/:id', authenticate, adminOnly, updateEvent);
router.delete('/:id', authenticate, adminOnly, deleteEvent);

export default router;
