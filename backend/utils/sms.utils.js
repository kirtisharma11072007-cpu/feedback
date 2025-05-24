const SMS_CONFIG = {
  BASE_URL: 'https://smsforall.com/portal/receive_api/api_request',
  LOGIN_ID: 'yash5545',
  PASSWORD: '2b69a5d9',
  AUTH_SCHEME: 'PLAIN',
  VERSION: '1.1',
  SENDER_ID: 'KANBRO',
  
};

export const sendSMS = async (mobileNumber, content) => {
  if (process.env.NODE_ENV !== 'production') {
    console.log('Development mode - Simulating SMS:', {
      to: mobileNumber,
      content: content.substring(0, 30) + '...'
    });
    return {
      success: true,
      simulated: true,
      message: 'SMS simulated in development mode'
    };
  }

  try {
    console.log('Attempting to send SMS:', {
      to: mobileNumber,
      content: content.substring(0, 30) + '...'
    });

    if (!mobileNumber || !content) {
      throw new Error('Mobile number and content are required');
    }

    const cleanMobileNumber = mobileNumber.replace(/\D/g, '');
    if (!cleanMobileNumber.match(/^91\d{10}$/)) {
      throw new Error('Invalid mobile number format');
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

    const params = new URLSearchParams({
      method: 'sendMessage',
      mobileno: cleanMobileNumber,
      content: content,
      loginid: SMS_CONFIG.LOGIN_ID,
      auth_scheme: SMS_CONFIG.AUTH_SCHEME,
      password: SMS_CONFIG.PASSWORD,
      v: SMS_CONFIG.VERSION
    });

    const url = `${SMS_CONFIG.BASE_URL}?${params.toString()}`;
    
    try {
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

      return {
        success: true,
        response: result,
        sentTo: cleanMobileNumber
      };
    } catch (fetchError) {
      if (fetchError.name === 'AbortError') {
        throw new Error('SMS API request timed out');
      }
      throw fetchError;
    } finally {
      clearTimeout(timeoutId);
    }

  } catch (error) {
    console.error('SMS sending error:', error);
    // In production, don't simulate success on error
    return {
      success: false,
      error: error.message || 'SMS sending failed',
      details: error
    };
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

  // Enhanced development mode logging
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
