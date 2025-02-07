import Joi from 'joi';
import mongoose from 'mongoose';

export const validateAllocation = async (req, res, next) => {
  try {
    // Skip validation for GET requests
    if (req.method === 'GET') {
      // For students, validate they have required data
      if (req.admin?.role?.toLowerCase() === 'student') {
        const Register = mongoose.model('Register');
        const student = await Register.findById(req.admin.adminId).lean();
        
        if (!student?.branch_id || !student?.year_id || !student?.division_id) {
          return res.status(400).json({ 
            message: 'Student profile incomplete', 
            details: 'Missing required academic details'
          });
        }
      }
      return next();
    }

    // For POST/PUT requests
    const schema = Joi.object({
      branch_id: Joi.string().required(),
      subject_id: Joi.string().required(),
      subject_name: Joi.string().required(),
      register_ids: Joi.string().required(),
      category: Joi.string().valid('Theory', 'Practical').required(),
      batch_id: Joi.string().allow(null, ''),
      division_id: Joi.string().required(),
      year_id: Joi.string().required(),
      day: Joi.string().allow(null, ''),
      startTime: Joi.object({
        hours: Joi.string(),
        minutes: Joi.string()
      }).allow(null),
      endTime: Joi.object({
        hours: Joi.string(),
        minutes: Joi.string()
      }).allow(null),
      maxClasses: Joi.number().allow(null),
      hall: Joi.string().allow(null, '')
    });

    const { error } = schema.validate(req.body);
    if (error) return res.status(400).json({ message: error.details[0].message });
    next();
  } catch (err) {
    console.error('Error in validateAllocation middleware:', err);
    res.status(500).json({ 
      message: 'Internal server error in validation',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};
