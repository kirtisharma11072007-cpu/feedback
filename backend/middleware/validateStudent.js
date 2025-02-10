import Joi from 'joi';

export const validateStudentRegistration = (req, res, next) => {
  const schema = Joi.object({
    firstName: Joi.string().trim().required()
      .min(2).max(50)
      .pattern(/^[a-zA-Z\s]*$/)
      .messages({
        'string.pattern.base': 'First name must contain only letters and spaces'
      }),

    surName: Joi.string().trim().required()
      .min(2).max(50)
      .pattern(/^[a-zA-Z\s]*$/)
      .messages({
        'string.pattern.base': 'Surname must contain only letters and spaces'
      }),

    fatherName: Joi.string(),
    motherName: Joi.string(),
    fullName: Joi.string().required(),
    dob: Joi.date().required(),
    gender: Joi.string().valid('Male', 'Female', 'Transgender', 'Prefer_Not_To_Say').required(),
    age: Joi.number(),
    placeOfBirth: Joi.string(),
    motherTongue: Joi.string(),
    bloodGroup: Joi.string(),
    nationality: Joi.string(),
    religion: Joi.string(),
    caste: Joi.string(),
    category: Joi.string(),
    aadharNumber: Joi.string().pattern(/^\d{12}$/),
    panNumber: Joi.string().pattern(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/),

    mobileNumber: Joi.string()
      .pattern(/^91[0-9]{10}$/)
      .required()
      .messages({
        'string.pattern.base': 'Mobile number must start with 91 followed by 10 digits'
      }),

    smsNumbers: Joi.array()
      .items(
        Joi.string()
          .pattern(/^91[0-9]{10}$/)
          .messages({
            'string.pattern.base': 'SMS numbers must be 10 digits'
          })
      )
      .default([]),

    alternateNumbers: Joi.array()
      .items(
        Joi.string()
          .pattern(/^91[0-9]{10}$/)
          .messages({
            'string.pattern.base': 'Alternate numbers must start with 91 followed by 10 digits'
          })
      )
      .optional(),
    fatherNumbers: Joi.array().items(Joi.string()),
    motherNumbers: Joi.array().items(Joi.string()),

    email: Joi.string()
      .email({ tlds: { allow: false } })
      .required()
      .messages({
        'string.email': 'Please enter a valid email address'
      }),

    alternateEmails: Joi.array()
      .items(
        Joi.string()
          .email({ tlds: { allow: false } })
          .messages({
            'string.email': 'Please enter valid email addresses'
          })
      )
      .optional(),

    fatherOccupation: Joi.string(),
    motherOccupation: Joi.string(),
    familyAnnualIncome: Joi.number(),
    permanentAddress: Joi.string().required(),
    temporaryAddress: Joi.string().required(),
    mentor_id: Joi.string().required(),
    universityRollNumber: Joi.string().required(),
    universityAdditionalNumber: Joi.string(),
    rollNumber: Joi.string().required(),
    branch_id: Joi.string().required(),
    year_id: Joi.string().required(),
    batch_id: Joi.string().required(),
    division_id: Joi.string().required(),


    // Add password validation rules
    password: Joi.when('$isUpdate', {
      is: true,
      then: Joi.string().min(6).max(12).optional(),
      otherwise: Joi.string().min(6).max(12).required()
    }),

    // Add validation for subject_ids
    subject_ids: Joi.array().items(Joi.string()).required(),

    designation_id: Joi.string().required(),

    // Add document status validation
    documentsComplete: Joi.string()
      .valid('completed', 'pending')
      .required(),

    remarks: Joi.string()
  });

  // Add custom validation context for update operations
  const options = {
    context: {
      isUpdate: req.method === 'PUT'
    },
    abortEarly: false // Return all errors instead of stopping at first error
  };

  const { error } = schema.validate(req.body, options);
  if (error) {
    return res.status(400).json({
      message: 'Validation error',
      details: error.details.map(err => ({
        field: err.path.join('.'),
        message: err.message
      }))
    });
  }
  next();
};
