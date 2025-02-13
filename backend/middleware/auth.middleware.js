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

        const adminObj = admin.toObject();
        req.admin = {
            ...adminObj,
            _id: admin._id,
            adminId: admin._id // Ensure both _id and adminId are available for metadata
        };
        
        // Add request metadata with proper format
        req.requestMeta = {
            ip: req.ip || req.connection.remoteAddress || 'unknown',
            browser_name: req.headers['user-agent'] || 'unknown',
            timestamp: new Date()
        };

        next();
    } catch (error) {
        res.status(401).json({ message: 'Authentication failed', error: error.message });
    }
};

export default authenticateAdmin;

