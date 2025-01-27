import Joi from 'joi';

export const validateAllocation = (req, res, next) => {
  const schema = Joi.object({
    branch_id: Joi.string().required(),
    subject_id: Joi.string().required(),
    subject_name: Joi.string().required(), // Add this line to allow subject_name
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
};
