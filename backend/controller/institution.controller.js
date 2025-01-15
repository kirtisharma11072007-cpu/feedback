import Institution from '../models/Institution.model.js';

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

export const createInstitution = async (req, res) => {
    try {
        const { college_name, college_abbr, college_address } = req.body;
        const newInstitution = new Institution({
            college_name,
            college_abbr,
            college_address
        });
        await newInstitution.save();
        res.status(201).json(newInstitution);
    } catch (error) {
        res.status(500).json({ message: 'Error creating institution', error: error.message });
    }
};
