import Institution from '../models/Institution.model.js';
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
        const institution = await Institution.findOne ();
        
        if (!institution) {
            return res.status(404).json({ message: 'Institution not found' });
        }

        const {
            college_name, college_abbr, college_address, college_code,
            society_name, email, website, phone_number, help_desk,
            marks_statement, hall_ticket, welcome_page
        } = req.body;

        Object.assign(institution, {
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
        });


        await institution.save();
        res.status(200).json(institution);
    } catch (error) {
        res.status(500).json({ message: 'Error updating institution', error: error.message });
    }
};
