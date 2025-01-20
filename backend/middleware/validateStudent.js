import Joi from 'joi';

export const validateStudentRegistration = (req, res, next) => {
  const schema = Joi.object({
    firstName: Joi.string().required(),
    surName: Joi.string().required(),
    fatherName: Joi.string(),
    motherName: Joi.string(),
    fullName: Joi.string().required(),
    dob: Joi.date().required(),
    gender: Joi.string().valid('male', 'female', 'transgender', 'prefer_not_to_say').required(),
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
    mobileNumber: Joi.string().pattern(/^91[0-9]{10}$/).required(),
    alternateNumbers: Joi.array().items(Joi.string().pattern(/^[0-9]+$/)).required(),
    fatherNumbers: Joi.array().items(Joi.string()),
    motherNumbers: Joi.array().items(Joi.string()),
    email: Joi.string().email().required(),
    fatherOccupation: Joi.string(),
    motherOccupation: Joi.string(),
    familyAnnualIncome: Joi.number(),
    permanentAddress: Joi.object({
      line1: Joi.string(),
      line2: Joi.string(),
      line3: Joi.string(),
      line4: Joi.string()
    }),
    temporaryAddress: Joi.object({
      line1: Joi.string(),
      line2: Joi.string(),
      line3: Joi.string(),
      line4: Joi.string()
    }),
    mentor_id: Joi.string().required(),
    universityRollNumber: Joi.string().required(),
    universityAdditionalNumber: Joi.string(),
    rollNumber: Joi.string().required(),
    branch_id: Joi.string().required(),
    year_id: Joi.string().required(),
    batch_id: Joi.string().required(),
    division_id: Joi.string().required(),
    username: Joi.string().required(),
    password: Joi.string().required(),
    subjects: Joi.object({
      main: Joi.array().items(
        Joi.object({
          subject_id: Joi.string().required(),
          subject_name: Joi.string().required()
        })
      ),
      elective: Joi.array().items(
        Joi.object({
          subject_id: Joi.string().required(),
          subject_name: Joi.string().required()
        })
      )
    }),
    designation_id: Joi.string().required(),
    documentsComplete: Joi.string().valid('completed', 'pending'),
    remarks: Joi.string()
  });

  const { error } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({
      message: 'Validation error',
      details: error.details.map(err => err.message)
    });
  }
  next();
};
