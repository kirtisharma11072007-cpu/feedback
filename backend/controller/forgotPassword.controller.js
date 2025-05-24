import bcrypt from 'bcryptjs';
import Registers from '../models/Registers.model.js';
import { sendOTPMessage } from '../utils/sms.utils.js';

export const verifyUserAndSendOTP = async (mobileNumber, dob) => {
  try {
    console.log('\n=== Processing Forgot Password Request ===');
    console.log('📱 Mobile:', mobileNumber);
    console.log('📅 DOB:', dob);

    if (!/^91[0-9]{10}$/.test(mobileNumber)) {
      console.log('❌ Invalid mobile number format');
      return { success: false, message: "Invalid mobile number format" };
    }

    const dobDate = new Date(dob);
    if (isNaN(dobDate.getTime()) || dobDate > new Date()) {
      console.log('❌ Invalid date of birth');
      return { success: false, message: "Invalid date of birth" };
    }

    const user = await Registers.findOne({
      mobileNumber,
      dob: dobDate,
      is_deleted: false
    });

    if (!user) {
      console.log('❌ User not found');
      return { success: false, message: "No user found with these details" };
    }

    console.log('✅ User found:', user.firstName);

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    user.resetPasswordOTP = otp;
    user.resetPasswordExpiry = Date.now() + 10 * 60 * 1000; // 10 minutes
    await user.save();

    console.log('✅ OTP generated and saved');

    const smsResult = await sendOTPMessage(mobileNumber, otp);
    console.log('📤 SMS Result:', smsResult);
    
    if (!smsResult.success && process.env.NODE_ENV !== 'development') {
      console.log('❌ SMS sending failed');
      user.resetPasswordOTP = undefined;
      user.resetPasswordExpiry = undefined;
      await user.save();
      return { 
        success: false, 
        message: "Failed to send OTP. Please try again.",
        error: smsResult.error 
      };
    }

    console.log('✅ Process completed successfully\n');

    return { 
      success: true, 
      message: "OTP sent successfully",
      otp: process.env.NODE_ENV === 'development' ? otp : undefined
    };

  } catch (error) {
    console.error('❌ Error in forgot password:', error);
    return {
      success: false,
      message: "Error processing request",
      error: error.message
    };
  }
};

export const verifyOTP = async (req, res) => {
  try {
    console.log('=== Processing OTP Verification ===');
    const { mobileNumber, otp } = req.body;
    console.log('📱 Mobile:', mobileNumber);
    console.log('🔑 OTP:', otp);

    const user = await Registers.findOne({
      mobileNumber,
      resetPasswordOTP: otp,
      resetPasswordExpiry: { $gt: Date.now() },
      is_deleted: false
    });

    if (!user) {
      console.log('❌ Invalid or expired OTP');
      return res.status(400).json({ 
        success: false, 
        message: "Invalid or expired OTP" 
      });
    }

    console.log('✅ OTP verified successfully for user:', user.firstName);

    // Don't clear OTP yet, it's needed for password reset
    res.json({ 
      success: true, 
      message: "OTP verified successfully" 
    });

  } catch (error) {
    console.error('❌ Error in OTP verification:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
};

export const resetPassword = async (req, res) => {
  try {
    console.log('=== Processing Password Reset Request ===');
    const { mobileNumber, otp, newPassword } = req.body;
    console.log('📱 Mobile:', mobileNumber);
    console.log('🔑 OTP:', otp);

    // Find user and verify OTP
    const user = await Registers.findOne({
      mobileNumber,
      resetPasswordOTP: otp,
      resetPasswordExpiry: { $gt: Date.now() },
      is_deleted: false
    });

    if (!user) {
      console.log('❌ Invalid or expired OTP');
      return res.status(400).json({ 
        success: false,
        message: "Invalid or expired OTP" 
      });
    }

    console.log('✅ OTP verified for user:', user.firstName);

    // Update password
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    user.resetPasswordOTP = undefined;
    user.resetPasswordExpiry = undefined;
    await user.save();

    console.log('✅ Password updated successfully\n');

    res.json({ 
      success: true,
      message: "Password reset successfully" 
    });

  } catch (error) {
    console.error('❌ Error in password reset:', error);
    res.status(500).json({
      success: false,
      message: "Error resetting password",
      error: error.message
    });
  }
};