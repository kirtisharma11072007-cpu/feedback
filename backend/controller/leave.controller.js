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
    console.log('Query Parameters:', { name, designation, status, startDate, endDate });
    const query = {};
    if (name) {
      query['register_id'] = { $regex: name, $options: 'i' };
    }
    if (designation) {
      query['designation_id'] = { $regex: designation, $options: 'i' };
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

    // Restrict access based on role
    if (req.admin.role === 'faculty' || req.admin.role === 'student') {
      query['register_id'] = req.admin.adminId;
    }

    console.log('Query Object:', query);
    const leaves = await Leave.find(query).populate('register_id designation_id');
    const leavesWithAppliedDate = leaves.map(leave => ({
      ...leave.toObject(),
      appliedDate: leave.metadata?.created?.datetime ? leave.metadata.created.datetime.toISOString().split('T')[0] : 'N/A'
    }));
    console.log('Leaves Found:', leavesWithAppliedDate);
    res.status(200).json(leavesWithAppliedDate);
  } catch (error) {
    console.error('Error fetching leaves:', error);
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
    const userId = req.user?.id || req.admin?.adminId
    if (leave.metadata?.created?.user_id.toString() !== userId) {
      return res.status(403).json({ error: 'Unauthorized action: Only the creator can delete this leave request' })
    }
    await leave.remove()
    res.status(200).json({ message: 'Leave deleted successfully' })
  } catch (error) {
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