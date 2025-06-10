import axios from 'axios';

const SMS_CONFIG = {
  BASE_URL: 'https://smsforall.com/portal/receive_api/api_request',
  LOGIN_ID: 'yash5545',
  PASSWORD: '2b69a5d9',
  AUTH_SCHEME: 'PLAIN',
  VERSION: '1.1',
  SENDER_ID: 'KANBRO',
  TIMEOUT: 30000, // 30 seconds
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY: 5000, // 5 seconds
  BATCH_SIZE: 1, // Process one at a time
  BATCH_DELAY: 5000 // 5 seconds between batches
};

const recentlySentMessages = new Map();
const MESSAGE_COOLDOWN = 300000; 
const MAX_RETRIES = 3;
const INITIAL_RETRY_DELAY = 2000; // 2 seconds
const MAX_RETRY_DELAY = 10000; // 10 seconds
const BATCH_SIZE = 2; // Process 2 SMS at a time
const BATCH_DELAY = 3000; // 3 seconds between batches
const CONNECTION_TIMEOUT = 20000; // 20 seconds

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const sendSMSWithRetry = async (mobileNumber, content, retryCount = 0) => {
  try {
    const cleanMobileNumber = mobileNumber.replace(/\D/g, '');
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
    console.log(`Attempt ${retryCount + 1}/${SMS_CONFIG.RETRY_ATTEMPTS} - Sending SMS to:`, cleanMobileNumber);

    const abortController = new AbortController();
    const timeoutId = setTimeout(() => abortController.abort(), SMS_CONFIG.TIMEOUT);

    try {
      // Using axios instead of fetch for better timeout handling
      const response = await axios({
        method: 'get',
        url: url,
        timeout: SMS_CONFIG.TIMEOUT,
        headers: {
          'Accept': 'text/plain',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive'
        },
        signal: abortController.signal
      });

      clearTimeout(timeoutId);
      return { success: true, response: response.data };

    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }

  } catch (error) {
    const isRetryableError = error.code === 'ECONNABORTED' || 
                            error.code === 'UND_ERR_CONNECT_TIMEOUT' ||
                            error.name === 'AbortError' ||
                            error.message.includes('timeout');

    if (isRetryableError && retryCount < SMS_CONFIG.RETRY_ATTEMPTS - 1) {
      console.log(`Retrying SMS after ${SMS_CONFIG.RETRY_DELAY}ms...`);
      await new Promise(resolve => setTimeout(resolve, SMS_CONFIG.RETRY_DELAY));
      return sendSMSWithRetry(mobileNumber, content, retryCount + 1);
    }

    // If all retries failed or non-retryable error
    console.error('SMS sending failed after all retries:', error.message);
    return {
      success: false,
      error: error.message,
      lastError: error
    };
  }
};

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

export const sendSMSBatch = async (recipients) => {
  const results = [];
  const errors = [];

  // Process one message at a time with delay
  for (let i = 0; i < recipients.length; i++) {
    const { mobileNumber, content, studentId } = recipients[i];
    console.log(`Processing SMS ${i + 1}/${recipients.length}`);

    try {
      const result = await sendSMSWithRetry(mobileNumber, content);
      
      if (result.success) {
        console.log(`Successfully sent SMS to ${mobileNumber}`);
        results.push({
          studentId,
          mobileNumber,
          success: true,
          response: result.response
        });
      } else {
        console.log(`Failed to send SMS to ${mobileNumber}:`, result.error);
        results.push({
          studentId,
          mobileNumber,
          success: false,
          error: result.error
        });
      }

      // Add delay between messages
      if (i < recipients.length - 1) {
        console.log(`Waiting ${SMS_CONFIG.BATCH_DELAY}ms before next message...`);
        await new Promise(resolve => setTimeout(resolve, SMS_CONFIG.BATCH_DELAY));
      }

    } catch (error) {
      console.error(`Error processing SMS for ${mobileNumber}:`, error);
      errors.push({
        studentId,
        mobileNumber,
        error: error.message
      });
    }
  }

  return {
    results,
    errors: errors.length > 0 ? errors : undefined
  };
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

  const subjectList = Array.isArray(subjects) 
    ? subjects.map(s => s.subjects_abbr || s.name).join(' , ')
    : subjects; // If it's already a string, use it directly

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
