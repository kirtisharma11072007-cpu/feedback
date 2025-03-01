import Leave from '../models/Leave.model.js'
import { initializeMetadata, updateDocumentMetadata } from './metadata.controller.js'

const createLeave = async (req, res) => {
  try {
    const leaveData = req.body
    leaveData.metadata = initializeMetadata(req) 
    leaveData.user_id = req.user?.id || req.admin?.adminId
    const leave = new Leave(leaveData)
    await leave.save()
    res.status(201).json(leave)
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
}

const getLeaves = async (req, res) => {
  try {
    const { name, designation, status, startDate, endDate } = req.query;
    const query = {};

    // Handle name and designation as ObjectId fields
    if (name) {
      query['register_id'] = name;  // Direct ObjectId match
    }
    if (designation) {
      query['designation_id'] = designation;  // Direct ObjectId match
    }
    if (status) {
      query.status = status;
    }

    if (startDate || endDate) {
      query.$and = [];
      if (startDate) {
        query.$and.push({
          $or: [
            { fromDate: { $gte: new Date(startDate) } },
            { toDate: { $gte: new Date(startDate) } }
          ]
        });
      }
      if (endDate) {
        query.$and.push({
          $or: [
            { fromDate: { $lte: new Date(endDate) } },
            { toDate: { $lte: new Date(endDate) } }
          ]
        });
      }
    }

    if (req.admin?.role === 'faculty' || req.admin?.role === 'student') {
      query['register_id'] = req.admin.adminId;
    }

    const leaves = await Leave.find(query)
      .populate('register_id')
      .populate('designation_id');

    const leavesWithAppliedDate = leaves.map(leave => ({
      ...leave.toObject(),
      appliedDate: leave.metadata?.created?.datetime 
        ? new Date(leave.metadata.created.datetime).toLocaleDateString('en-GB') 
        : 'N/A'
    }));

    res.status(200).json(leavesWithAppliedDate);
  } catch (error) {
    console.error('Error in getLeaves:', error);
    res.status(400).json({ error: error.message });
  }
};

const getLeaveById = async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id).populate('register_id designation_id')
    if (!leave) {
      return res.status(404).json({ error: 'Leave not found' })
    }
    res.status(200).json(leave)
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
}

const updateLeave = async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id)
    if (!leave) {
      return res.status(404).json({ error: 'Leave not found' })
    }
    const updatedData = req.body
    if (req.admin?.adminId) {
      updatedData.metadata = updateDocumentMetadata(req, leave.metadata)
    }
    updatedData.user_id = req.user?.id || req.admin?.adminId
    Object.assign(leave, updatedData)
    await leave.save()
    res.status(200).json(leave)
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
}

const deleteLeave = async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id)
    if (!leave) {
      return res.status(404).json({ error: 'Leave not found' })
    }
    
    if (leave.status !== 'Pending') {
      return res.status(403).json({ error: 'Only pending leave requests can be deleted' })
    }
    
    const userId = req.admin?.adminId || req.user?.id
    const userRole = req.admin?.role

    const isCreator = leave.metadata?.created?.user_id.toString() === userId?.toString()
    
    if (!isCreator) {
      return res.status(403).json({ 
        error: 'You can only delete your own leave requests'
      })
    }
    
    await leave.remove()
    
    res.status(200).json({ message: 'Leave deleted successfully' })
  } catch (error) {
    console.error('Error in deleteLeave:', error)
    res.status(400).json({ error: error.message })
  }
}

export default {
  createLeave,
  getLeaves,
  getLeaveById,
  updateLeave,
  deleteLeave
}