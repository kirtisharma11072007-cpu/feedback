import Joi from 'joi';

export const validateStudentRegistration = (req, res, next) => {
  const formatPhoneNumber = (num) => {
    if (!num) return null;
    const cleaned = num.toString().replace(/\D/g, '');
    if (cleaned.length < 10) return null;
    return cleaned.startsWith('91') ? cleaned : `91${cleaned.slice(-10)}`;
  };

  if (req.body.mobileNumber) {
    req.body.mobileNumber = formatPhoneNumber(req.body.mobileNumber);
  }
  
  if (req.body.smsNumbers) {
    req.body.smsNumbers = req.body.smsNumbers
      .map(formatPhoneNumber)
      .filter(num => num !== null);
  }
  
  if (req.body.alternateNumbers) {
    req.body.alternateNumbers = req.body.alternateNumbers
      .map(formatPhoneNumber)
      .filter(num => num !== null);
  }
  
  if (req.body.fatherNumbers) {
    req.body.fatherNumbers = req.body.fatherNumbers
      .map(formatPhoneNumber)
      .filter(num => num !== null);
  }
  
  if (req.body.motherNumbers) {
    req.body.motherNumbers = req.body.motherNumbers
      .map(formatPhoneNumber)
      .filter(num => num !== null);
  }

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

    fatherName: Joi.string().allow(''),
    motherName: Joi.string().allow(''),
    fullName: Joi.string().required(),
    dob: Joi.date().required(),
    gender: Joi.string().valid('Male', 'Female', 'Transgender', 'Prefer_Not_To_Say').required(),
    age: Joi.number(),
    placeOfBirth: Joi.string(),
    motherTongue: Joi.string(),
    bloodGroup: Joi.string(),
    nationality: Joi.string(),
    religion: Joi.string(),
    caste: Joi.string().allow(''),
    category: Joi.string(),
    aadharNumber: Joi.string().pattern(/^\d{12}$/).allow(''),
    panNumber: Joi.string().pattern(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/).allow(''),

    mobileNumber: Joi.string()
      .pattern(/^91[0-9]{10}$/)
      .required()
      .messages({
        'string.pattern.base': 'Mobile number must be 10 digits'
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
            'string.pattern.base': 'Alternate numbers must be 10 digits'
          })
      )
      .default([]),

    fatherNumbers: Joi.array()
      .items(
        Joi.string()
          .pattern(/^91[0-9]{10}$/)
          .messages({
            'string.pattern.base': 'Father numbers must be 10 digits'
          })
      )
      .default([]),

    motherNumbers: Joi.array()
      .items(
        Joi.string()
          .pattern(/^91[0-9]{10}$/)
          .messages({
            'string.pattern.base': 'Mother numbers must be 10 digits'
          })
      )
      .default([]),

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
      .default([]),

    fatherOccupation: Joi.string().allow(''),
    motherOccupation: Joi.string().allow(''),
    familyAnnualIncome: Joi.number().allow(''),
    permanentAddress: Joi.string().required(),
    temporaryAddress: Joi.string().required(),
    mentor_id: Joi.string().required(),
    universityRollNumber: Joi.string().required(),
    universityAdditionalNumber: Joi.string().allow(''),
    rollNumber: Joi.string().required(),
    branch_id: Joi.string().required(),
    year_id: Joi.string().required(),
    batch_id: Joi.string().required(),
    division_id: Joi.string().required(),
    password: Joi.when('$isUpdate', {
      is: true,
      then: Joi.string().min(6).max(12).optional(),
      otherwise: Joi.string().min(6).max(12).required()
    }),
    subject_ids: Joi.array().items(Joi.string()).required(),
    designation_id: Joi.string().required(),
    documentsComplete: Joi.string()
      .valid('completed', 'pending')
      .required(),
    remarks: Joi.string().allow('')
  });

  const options = {
    context: {
      isUpdate: req.method === 'PUT'
    },
    abortEarly: false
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
