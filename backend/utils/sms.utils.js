import dotenv from 'dotenv';

dotenv.config();

const SMS_CONFIG = {
  BASE_URL: process.env.SMS_API_URL || 'https://smsforall.com/portal/receive_api/api_request',
  LOGIN_ID: process.env.SMS_LOGIN_ID,
  PASSWORD: process.env.SMS_PASSWORD,
  AUTH_SCHEME: 'PLAIN',
  VERSION: '1.1',
  SENDER_ID: process.env.SMS_SENDER_ID || 'KANBRO',
  MAX_RETRIES: 3,
  TIMEOUT: 10000, // 10 seconds
};

const validateResponse = (response) => {
  // Add proper response validation based on SMS provider's documentation
  if (response.includes('success') || response.includes('ok')) {
    return true;
  }
  return false;
};

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

export const sendSMS = async (mobileNumber, content) => {
  let attempts = 0;
  
  while (attempts < SMS_CONFIG.MAX_RETRIES) {
    try {
      console.log(`Sending SMS attempt ${attempts + 1}/${SMS_CONFIG.MAX_RETRIES}`);

      if (!SMS_CONFIG.LOGIN_ID || !SMS_CONFIG.PASSWORD) {
        throw new Error('SMS credentials not configured');
      }

      if (!mobileNumber || !content) {
        throw new Error('Mobile number and content are required');
      }

      const cleanMobileNumber = mobileNumber.replace(/\D/g, '');
      if (!cleanMobileNumber.match(/^91\d{10}$/)) {
        throw new Error('Invalid mobile number format');
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), SMS_CONFIG.TIMEOUT);

      const params = new URLSearchParams({
        method: 'sendMessage',
        mobileno: cleanMobileNumber,
        content: content,
        loginid: SMS_CONFIG.LOGIN_ID,
        auth_scheme: SMS_CONFIG.AUTH_SCHEME,
        password: SMS_CONFIG.PASSWORD,
        v: SMS_CONFIG.VERSION,
        senderid: SMS_CONFIG.SENDER_ID
      });

      const url = `${SMS_CONFIG.BASE_URL}?${params.toString()}`;
      
      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          'Accept': 'text/plain',
          'Cache-Control': 'no-cache'
        }
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.text();
      
      if (!validateResponse(result)) {
        throw new Error(`Invalid SMS response: ${result}`);
      }

      console.log('SMS sent successfully:', {
        to: cleanMobileNumber,
        response: result,
        attempt: attempts + 1
      });

      return {
        success: true,
        response: result,
        sentTo: cleanMobileNumber
      };

    } catch (error) {
      attempts++;
      console.error('SMS sending error:', {
        attempt: attempts,
        error: error.message,
        mobileNumber
      });

      if (attempts < SMS_CONFIG.MAX_RETRIES) {
        // Exponential backoff
        await delay(Math.pow(2, attempts) * 1000);
        continue;
      }

      if (process.env.NODE_ENV === 'development') {
        console.log('Development mode - Simulating SMS success despite error');
        return {
          success: true,
          simulated: true,
          error: error.message
        };
      }

      return {
        success: false,
        error: error.message,
        attempts
      };
    }
  }
};

export const scheduleAndSendSMS = async (mobileNumber, content, scheduleDate = null) => {
  try {
      if (!mobileNumber || !content) {
          throw new Error('Mobile number and content are required');
      }

      if (!scheduleDate) {
          return sendSMS(mobileNumber, content);
      }

      const scheduledTime = new Date(scheduleDate);
      if (scheduledTime < new Date()) {
          throw new Error('Schedule time must be in the future');
      }

      const scheduledSMS = new ScheduledSMS({
          mobileNumber,
          content,
          scheduledTime,
          status: 'PENDING'
      });

      await scheduledSMS.save();
      return {
          success: true,
          scheduled: true,
          scheduledTime
      };

  } catch (error) {
      console.error('SMS scheduling error:', error);
      return {
          success: false,
          error: error.message
      };
  }
};

export const generateAbsenteeMessage = (studentName, date, subjects) => {
  const formattedDate = new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  const subjectList = subjects.map(s => s.subjects_abbr || s.name).join(' , ');

  return `DEAR PARENTS, YOUR WARD ${studentName} IS ABSENT ON ${formattedDate} FOR FOLLOWING SUBJECTS : ${subjectList}\nGREENWOOD`;
};


export const sendOTPMessage = async (mobileNumber, otp) => {
  const message = `Your OTP for password reset is: ${otp}. Valid for 10 minutes. Please do not share this OTP with anyone.\nGREENWOOD`;

  if (process.env.NODE_ENV !== 'production') {
    console.log('\n=== Development Mode OTP Details ===');
    console.log('📱 Mobile Number:', mobileNumber);
    console.log('🔑 OTP:', otp);
    console.log('📝 Message:', message);
    console.log('==============================\n');
    
    return { 
      success: true,
      simulated: true,
      otp,
      message
    };
  }

  return sendSMS(mobileNumber, message);
};
