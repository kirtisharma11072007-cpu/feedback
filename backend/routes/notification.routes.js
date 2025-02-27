import  express from 'express';

import notificationController from '../controller/notification.controller.js'

import authenticate, { adminOnly, facultyAndAdmin } from '../middleware/adminOnly.js';


const router = express.Router();


router.post('/', [authenticate, adminOnly], notificationController.createNotification);

router.put('/:id', [authenticate, adminOnly], notificationController.updateNotification);

router.delete('/:id', [authenticate, adminOnly], notificationController.deleteNotification);

router.get('/', authenticate, notificationController.getNotifications);

router.get('/public/login', notificationController.getPublicLoginNotifications);


export default router;
