import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.model.js';
import { generateAccessToken } from '../utils/generateTokens.js';

export const authenticateAdmin = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: 'Authentication required', code: 'AUTH_REQUIRED' });
    }

    const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    const admin = await Admin.findById(decoded.userId);
    
    if (!admin) {
      return res.status(401).json({ message: 'Authentication failed', code: 'AUTH_FAILED' });
    }

    req.admin = { ...admin.toObject(), _id: admin._id, adminId: admin._id };
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return handleExpiredToken(req, res, next);
    }
    return res.status(401).json({ message: 'Invalid token', code: 'INVALID_TOKEN' });
  }
};

const handleExpiredToken = async (req, res, next) => {
  try {
    const refreshToken = req.cookies.refreshToken;
    if (!refreshToken) {
      return res.status(401).json({ message: 'Access token expired, please login again', code: 'TOKEN_EXPIRED' });
    }

    const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
    const admin = await Admin.findById(decoded.userId);

    if (!admin) {
      return res.status(401).json({ message: 'Authentication failed', code: 'AUTH_FAILED' });
    }

    const newAccessToken = generateAccessToken(admin);
    res.status(200).json({ newAccessToken });

    req.admin = { ...admin.toObject(), _id: admin._id, adminId: admin._id };
    next();
  } catch (refreshError) {
    return res.status(401).json({ message: 'Session expired, please login again', code: 'SESSION_EXPIRED' });
  }
};
