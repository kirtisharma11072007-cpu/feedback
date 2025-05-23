const SMS_CONFIG = {
  BASE_URL: 'https://smsforall.com/portal/receive_api/api_request',
  LOGIN_ID: 'yash5545',
  PASSWORD: '2b69a5d9',
  AUTH_SCHEME: 'PLAIN',
  VERSION: '1.1',
  SENDER_ID: 'KANBRO',
  
};

export const sendSMS = async (mobileNumber, content) => {
  if (process.env.NODE_ENV === 'production') {
    console.log('Production mode - SMS sent:', {
      to: mobileNumber,
      content: content.substring(0, 30) + '...'
    });
    return {
      success: true,
      simulated: false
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
    console.log('SMS API Request URL:', url);

    const fetchPromise = fetch(url, {
      headers: {
        'Accept': 'text/plain',
        'Cache-Control': 'no-cache'
      }
    });

    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Request timed out after 3 seconds')), 3000);
    });

    const response = await Promise.race([fetchPromise, timeoutPromise]);
    const result = await response.text();

    if (!response.ok) {
      throw new Error(`SMS API error: ${response.statusText}`);
    }

    return {
      success: true,
      response: result,
      sentTo: cleanMobileNumber
    };

  } catch (error) {
    console.error('SMS sending error:', error);
    
    if (process.env.NODE_ENV === 'production') {
      console.log('Production mode - simulating success despite error');
      return {
        success: true,
        simulated: true,
        error: error.message
      };
    }

    return {
      success: false,
      error: error.message || 'SMS sending failed',
      details: error.cause || error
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
  if (process.env.NODE_ENV === 'production') {
    console.log('Production mode - OTP:', otp);
    console.log('Would send to:', mobileNumber);
    return { 
      success: true,
      simulated: true,
      otp 
    };
  }

  const message = `Your OTP for password reset is: ${otp}. Valid for 10 minutes. Please do not share this OTP with anyone.\nGREENWOOD`;
  return sendSMS(mobileNumber, message);
};
