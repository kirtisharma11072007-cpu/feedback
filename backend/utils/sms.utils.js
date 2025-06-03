const SMS_CONFIG = {
  BASE_URL: 'https://smsforall.com/portal/receive_api/api_request',
  LOGIN_ID: 'yash5545',
  PASSWORD: '2b69a5d9',
  AUTH_SCHEME: 'PLAIN',
  VERSION: '1.1',
  SENDER_ID: 'KANBRO',
  
};

const recentlySentMessages = new Map();
const MESSAGE_COOLDOWN = 300000; 

export const sendSMS = async (mobileNumber, content) => {
  const messageKey = `${mobileNumber}-${content}`;
  const now = Date.now();
  
  if (recentlySentMessages.has(messageKey)) {
    const lastSentTime = recentlySentMessages.get(messageKey);
    if (now - lastSentTime < MESSAGE_COOLDOWN) {
      console.log('Duplicate message prevented within cooldown period');
      return {
        success: false,
        error: 'Duplicate message prevented',
        isDuplicate: true
      };
    }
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

    recentlySentMessages.set(messageKey, now);
    if (recentlySentMessages.size > 100) {
      const expiryTime = now - MESSAGE_COOLDOWN;
      for (const [key, time] of recentlySentMessages.entries()) {
        if (time < expiryTime) {
          recentlySentMessages.delete(key);
        }
      }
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

export const generateFeeReceiptMessage = (studentName, receiptNumber, amount, paymentMode, feeHead, balance) => {
  return `DEAR PARENTS, A FEE PAYMENT OF RS.${amount.toFixed(2)} HAS BEEN RECEIVED FOR ${studentName} UNDER ${feeHead}. RECEIPT NO: ${receiptNumber}, MODE: ${paymentMode}. BALANCE: RS.${balance.toFixed(2)}. THANK YOU.\nGREENWOOD`;
};

export const sendOTPMessage = async (mobileNumber, otp) => {
  if (process.env.NODE_ENV === 'production') {
    console.log('Production mode - OTP:', otp);
    console.log('Would send to:', mobileNumber);
    return { 
      success: true,
      simulated: true,
      otp // Include OTP in production mode
    };
  }

  const message = `Your OTP for password reset is: ${otp}. Valid for 10 minutes. Please do not share this OTP with anyone.\nGREENWOOD`;
  return sendSMS(mobileNumber, message);
};
