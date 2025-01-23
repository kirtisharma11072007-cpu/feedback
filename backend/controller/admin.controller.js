import  bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import  Admin from "../models/Admin.model.js";

export const login = async (req, res) => {
  const { email, password } = req.body;

  try {
    const admin = await Admin.findOne({ email });

    if (!admin) {
      return res.status(404).json({ message: "Admin not found" });
    }

    const isMatch = await bcrypt.compare(password, admin.password);

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }
    const token = jwt.sign(
      { adminId: admin._id, designation_id: admin.designation_id },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }  // Changed from "1h" to "10s"
    );

    res.json({ token, message: "Login successful" });
  } catch (error) {
    console.error("Error during login:", error);
    res.status(500).json({ message: "Server error" });
  }
}

export const changePassword = async (req, res) => {
  const { oldPassword, newPassword } = req.body;
  const adminId = req.admin.adminId;

  try {
    console.log('Attempting password change for adminId:', adminId);

    if (!adminId) {
      console.log('No adminId found in request');
      return res.status(400).json({ message: "Invalid admin ID" });
    }

    // Validate password
    if (!oldPassword || !newPassword) {
      return res.status(400).json({ message: "Both old and new passwords are required" });
    }

    if (newPassword.length < 6 || newPassword.length > 12) {
      return res.status(400).json({
        message: "Password must be between 6 and 12 characters",
      });
    }

    // Find admin
    const admin = await Admin.findById(adminId);
    console.log('Admin found:', admin ? 'Yes' : 'No');

    if (!admin) {
      return res.status(404).json({ message: "Admin not found" });
    }

    // Verify old password
    const isMatch = await bcrypt.compare(oldPassword, admin.password);
    console.log('Password match:', isMatch ? 'Yes' : 'No');

    if (!isMatch) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update password
    admin.password = hashedPassword;
    await admin.save();

    console.log('Password updated successfully');
    res.json({ message: "Password updated successfully" });
  } catch (error) {
    console.error("Error in changePassword:", error);
    res.status(500).json({ 
      message: "Server error", 
      error: process.env.NODE_ENV === 'development' ? error.message : undefined 
    });
  }
};