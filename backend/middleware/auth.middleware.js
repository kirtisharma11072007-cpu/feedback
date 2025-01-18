import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.model.js';

export const authenticateAdmin = async (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');
        if (!token) {
            return res.status(401).json({ message: 'Authentication required' });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const admin = await Admin.findOne({ _id: decoded._id });

        if (!admin) {
            return res.status(401).json({ message: 'Authentication failed' });
        }

        // Add admin info for metadata tracking
        req.admin = {
            ...admin.toObject(),
            adminId: admin._id // Ensure adminId is available for metadata
        };
        
        // Add request metadata
        req.requestMeta = {
            ip: req.ip || req.connection.remoteAddress,
            userAgent: req.headers['user-agent'],
            timestamp: new Date()
        };

        next();
    } catch (error) {
        res.status(401).json({ message: 'Authentication failed', error: error.message });
    }
};

export default authenticateAdmin;

