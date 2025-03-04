import Infraction from '../models/Infraction.model.js';
import { extractRequestMetadata, createMetadataObject } from '../utils/metadata.utils.js';

export const createInfraction = async (req, res) => {
    try {
        const { title, content, severity, student_id, branch_id, year_id, division_id, batch_id } = req.body;

        if (!title || !content || !severity || !student_id || !branch_id || !year_id || !division_id) {
            return res.status(400).json({ message: 'Missing required fields' });
        }

        const validSeverities = ['Low', 'Moderate', 'Major', 'Critical'];
        if (!validSeverities.includes(severity)) {
            return res.status(400).json({ message: 'Invalid severity level' });
        }

        const staff_id = req.admin.adminId;

        const { ip, browser_name, user_id } = extractRequestMetadata(req);
        const metadata = {
            created: createMetadataObject(user_id, ip, browser_name)
        };

        const infraction = new Infraction({
            title,
            content,
            severity,
            student_id,
            staff_id,
            branch_id,
            year_id,
            division_id,
            batch_id,
            metadata
        });

        await infraction.save();

        const populatedInfraction = await Infraction.findById(infraction._id)
            .populate('student_id', 'firstName surName fullName rollNumber')
            .populate('staff_id', 'firstName surName fullName')
            .populate('branch_id', 'name')
            .populate('year_id', 'name')
            .populate('division_id', 'name')
            .populate('batch_id', 'name');

        res.status(201).json(populatedInfraction);
    } catch (error) {
        console.error('Error in createInfraction:', error);
        res.status(500).json({
            message: error.name === 'ValidationError' ? error.message : 'Error creating infraction',
            error: error.message
        });
    }
};

export const getInfractions = async (req, res) => {
    try {
        const {
            staff_id,
            student_id,
            startDate,
            endDate,
            severity,
            branch_id,
            year_id,
            division_id,
            batch_id,
            rollNumber
        } = req.query;

        const query = { is_deleted: false };

        // Apply basic filters
        if (staff_id) query.staff_id = staff_id;
        if (student_id) query.student_id = student_id;
        if (severity) query.severity = severity;
        if (branch_id) query.branch_id = branch_id;
        if (year_id) query.year_id = year_id;
        if (division_id) query.division_id = division_id;
        if (batch_id) query.batch_id = batch_id;

        if (startDate || endDate) {
            query['metadata.created.datetime'] = {};
            if (startDate) {
                query['metadata.created.datetime'].$gte = new Date(startDate);
            }
            if (endDate) {
                const endDateTime = new Date(endDate);
                endDateTime.setHours(23, 59, 59, 999);
                query['metadata.created.datetime'].$lte = endDateTime;
            }
        }

        if (rollNumber) {
            const students = await mongoose.model('Register').find({
                rollNumber: new RegExp(rollNumber, 'i'),
                is_deleted: false
            }).select('_id');
            
            query.student_id = { $in: students.map(s => s._id) };
        }

        console.log('Query:', JSON.stringify(query, null, 2));

        const infractions = await Infraction.find(query)
            .populate('student_id', 'firstName surName fullName rollNumber')
            .populate('staff_id', 'firstName surName fullName role')
            .populate('branch_id', 'name')
            .populate('year_id', 'name')
            .populate('division_id', 'name')
            .populate('batch_id', 'name')
            .sort({ 'metadata.created.datetime': -1 });

        console.log(`Found ${infractions.length} infractions`);
        res.json(infractions);
    } catch (error) {
        console.error('Error in getInfractions:', error);
        res.status(500).json({
            message: 'Error fetching infractions',
            error: error.message
        });
    }
};

export const getInfractionById = async (req, res) => {
    try {
        const { id } = req.params;
        const { role, adminId } = req.admin;

        const infraction = await Infraction.findOne({ _id: id, is_deleted: false })
            .populate('student_id', 'firstName surName fullName rollNumber')
            .populate('staff_id', 'firstName surName fullName')
            .populate('branch_id', 'name')
            .populate('year_id', 'name')
            .populate('division_id', 'name')
            .populate('batch_id', 'name');

        if (!infraction) {
            return res.status(404).json({ message: 'Infraction not found' });
        }

        if (role === 'student' && infraction.student_id._id.toString() !== adminId) {
            return res.status(403).json({ message: 'Access denied' });
        }

        res.json(infraction);
    } catch (error) {
        console.error('Error in getInfractionById:', error);
        res.status(500).json({
            message: 'Error fetching infraction',
            error: error.message
        });
    }
};

export const updateInfraction = async (req, res) => {
    try {
        const { id } = req.params;
        const { role, adminId } = req.admin;
        const { title, content, severity } = req.body;

        if (!title || !content || !severity) {
            return res.status(400).json({ message: 'Missing required fields' });
        }

        const validSeverities = ['Low', 'Moderate', 'Major', 'Critical'];
        if (!validSeverities.includes(severity)) {
            return res.status(400).json({ message: 'Invalid severity level' });
        }

        const infraction = await Infraction.findOne({ _id: id, is_deleted: false });

        if (!infraction) {
            return res.status(404).json({ message: 'Infraction not found' });
        }

        if (role === 'faculty' && infraction.staff_id.toString() !== adminId) {
            return res.status(403).json({ message: 'Access denied - You can only edit your own infractions' });
        }

        const { ip, browser_name, user_id } = extractRequestMetadata(req);
        const updatedMetadata = {
            ...infraction.metadata,
            last_updated: createMetadataObject(user_id, ip, browser_name)
        };

        const updatedInfraction = await Infraction.findByIdAndUpdate(
            id,
            { 
                title, 
                content, 
                severity,
                metadata: updatedMetadata
            },
            { new: true, runValidators: true }
        )
        .populate('student_id', 'firstName surName fullName rollNumber')
        .populate('staff_id', 'firstName surName fullName')
        .populate('branch_id', 'name')
        .populate('year_id', 'name')
        .populate('division_id', 'name')
        .populate('batch_id', 'name');

        res.json(updatedInfraction);
    } catch (error) {
        console.error('Error in updateInfraction:', error);
        res.status(500).json({
            message: error.name === 'ValidationError' ? error.message : 'Error updating infraction',
            error: error.message
        });
    }
};

export const deleteInfraction = async (req, res) => {
    try {
        const { id } = req.params;
        const { role, adminId } = req.admin;

        const infraction = await Infraction.findOne({ _id: id, is_deleted: false });

        if (!infraction) {
            return res.status(404).json({ message: 'Infraction not found' });
        }

        if (role === 'faculty' && infraction.staff_id.toString() !== adminId) {
            return res.status(403).json({ message: 'Access denied' });
        }

        const { ip, browser_name, user_id } = extractRequestMetadata(req);
        const updatedMetadata = {
            ...infraction.metadata,
            last_updated: createMetadataObject(user_id, ip, browser_name)
        };

        await Infraction.findByIdAndUpdate(id, {
            is_deleted: true,
            is_disabled: true,
            metadata: updatedMetadata
        });

        res.status(204).send();
    } catch (error) {
        console.error('Error in deleteInfraction:', error);
        res.status(500).json({
            message: 'Error deleting infraction',
            error: error.message
        });
    }
};