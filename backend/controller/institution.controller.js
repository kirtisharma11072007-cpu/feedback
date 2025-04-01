import Institution from '../models/Institution.model.js';
import { initializeMetadata, updateDocumentMetadata } from './metadata.controller.js';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join(process.cwd(), '..', 'frontend', 'public', 'assets', 'custom');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    cb(null, 'logo.jpg');
  }
});

const upload = multer({ 
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Only image files are allowed'));
    }
    cb(null, true);
  },
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
}).single('logo');

export const uploadLogo = (req, res) => {
  upload(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ message: err.message });
    }

    try {
      const institution = await Institution.findOne();
      if (!institution) {
        return res.status(404).json({ message: 'Institution not found' });
      }

      institution.logo_path = '/assets/custom/logo.jpg';
      await institution.save();

      res.status(200).json({ 
        message: 'Logo uploaded successfully',
        logo_path: institution.logo_path
      });
    } catch (error) {
      res.status(500).json({ message: 'Error updating logo', error: error.message });
    }
  });
};

export const getInstitutionDetails = async (req, res) => {
    try {
        const institution = await Institution.findOne();
        if (!institution) {
            return res.status(404).json({ message: 'Institution details not found' });
        }
        res.status(200).json(institution);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching institution details', error: error.message });
    }
};

export const updateInstitution = async (req, res) => {
    try {
        if (!req.body) {
            return res.status(400).json({ message: 'No update data provided' });
        }

        let institution = await Institution.findOne();
        const isNewInstitution = !institution;
        
        const {
            college_name, college_abbr, college_address, college_code,
            society_name, email, website, phone_number, help_desk,
            marks_statement, hall_ticket, welcome_page
        } = req.body;

        // Validate required fields
        const requiredFields = ['college_name', 'college_abbr', 'college_address', 
                              'college_code', 'society_name', 'email', 'website', 
                              'phone_number', 'help_desk'];
        
        const missingFields = requiredFields.filter(field => !req.body[field]);
        if (missingFields.length > 0) {
            return res.status(400).json({ 
                message: 'Missing required fields', 
                fields: missingFields 
            });
        }

        const institutionData = {
            college_name,
            college_abbr,
            college_address,
            college_code,
            society_name,
            email,
            website,
            phone_number,
            help_desk,
            marks_statement,
            hall_ticket,
            welcome_page
        };

        if (isNewInstitution) {
            institutionData.metadata = initializeMetadata(req);
            institution = new Institution(institutionData);
        } else {
            institutionData.metadata = updateDocumentMetadata(req, institution.metadata);
            institution = await Institution.findOneAndUpdate(
                {},
                institutionData,
                { new: true, runValidators: true }
            );
        }

        if (!institution) {
            return res.status(500).json({ message: 'Failed to save institution' });
        }

        res.status(isNewInstitution ? 201 : 200).json(institution);
    } catch (error) {
        console.error('Institution save error:', error);
        res.status(500).json({ 
            message: 'Error saving institution', 
            error: error.message,
            details: error.errors || error.stack
        });
    }
};
