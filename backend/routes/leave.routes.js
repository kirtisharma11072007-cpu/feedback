import express from 'express'

import leaveController from '../controller/leave.controller.js'

import authenticate, { adminOnly } from '../middleware/adminOnly.js'

const router = express.Router()

router.post('/', authenticate, leaveController.createLeave)
router.get('/', authenticate, leaveController.getLeaves)
router.get('/:id', authenticate, leaveController.getLeaveById)
router.put('/:id', authenticate, leaveController.updateLeave)
router.delete('/:id', authenticate, leaveController.deleteLeave)

export default router