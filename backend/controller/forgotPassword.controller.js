import bcrypt from 'bcryptjs';
import Registers from '../models/Registers.model.js';
import { sendOTPMessage } from '../utils/sms.utils.js';

export const verifyUserAndSendOTP = async (req, res) => {
  try {
    const { mobileNumber, dob } = req.body;

    if (!/^91[0-9]{10}$/.test(mobileNumber)) {
      return res.status(400).json({ message: "Invalid mobile number format" });
    }

    const dobDate = new Date(dob);
    if (isNaN(dobDate.getTime()) || dobDate > new Date()) {
      return res.status(400).json({ message: "Invalid date of birth" });
    }

    const user = await Registers.findOne({
      mobileNumber,
      dob: dobDate,
      is_deleted: false
    });

    if (!user) {
      return res.status(404).json({ message: "No user found with these details" });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    user.resetPasswordOTP = otp;
    user.resetPasswordExpiry = Date.now() + 10 * 60 * 1000; // 10 minutes
    await user.save();

    const smsResult = await sendOTPMessage(mobileNumber, otp);
    if (process.env.NODE_ENV === 'development') {
      return res.json({
        message: "OTP sent successfully (Development Mode)",
        otp: otp,
        simulated: true
      });
    }
    if (!smsResult.success) {
      user.resetPasswordOTP = undefined;
      user.resetPasswordExpiry = undefined;
      await user.save();

      return res.status(500).json({
        message: "Failed to send OTP. Please try again.",
        error: smsResult.error
      });
    }

    res.json({ message: "OTP sent successfully" });

  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      message: "Error processing request",
      error: error.message
    });
  }
};

export const verifyOTP = async (req, res) => {
  try {
    const { mobileNumber, otp } = req.body;

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({ message: "Invalid OTP format" });
    }

    const user = await Registers.findOne({
      mobileNumber,
      resetPasswordOTP: otp,
      resetPasswordExpiry: { $gt: Date.now() },
      is_deleted: false
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    user.resetPasswordOTP = undefined;
    user.resetPasswordExpiry = undefined;
    await user.save();

    res.json({ message: "OTP verified successfully" });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { mobileNumber, otp, newPassword } = req.body;

    const user = await Registers.findOne({
      mobileNumber,
      resetPasswordOTP: otp,
      resetPasswordExpiry: { $gt: Date.now() },
      is_deleted: false
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    user.resetPasswordOTP = undefined;
    user.resetPasswordExpiry = undefined;
    await user.save();

    res.json({ message: "Password reset successfully" });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
