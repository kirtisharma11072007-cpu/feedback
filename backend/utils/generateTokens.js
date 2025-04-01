import jwt from 'jsonwebtoken';

export const generateAccessToken = (user, role) => {
  return jwt.sign(
    { 
      adminId: user._id,
      email: user.email,
      role,
      designation_id: user.designation_id
    },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  );
};

export const generateRefreshToken = (user, role) => {
  return jwt.sign(
    { 
      adminId: user._id,
      role,
      designation_id: user.designation_id
    },
    process.env.REFRESH_TOKEN_SECRET,
    { expiresIn: '7d' }
  );  
};