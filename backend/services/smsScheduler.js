import cron from 'node-cron';
import ScheduledSMS from '../models/ScheduledSMS.js';
import Absent from '../models/Absent.model.js'; // Fixed import path
import { sendSMS, generateAbsenteeMessage } from '../utils/sms.utils.js';

const processSMSQueue = async () => {
  try {
    const pendingSMS = await ScheduledSMS.find({
      status: 'PENDING',
      scheduledTime: { $lte: new Date() },
      retryCount: { $lt: 3 }
    }).lean();

    console.log(`Processing ${pendingSMS.length} pending SMS messages`);

    for (const sms of pendingSMS) {
      try {
        const result = await sendSMS(sms.mobileNumber, sms.content);
        
        const updateData = {
          status: result.success ? 'SENT' : 'FAILED',
          lastAttempt: new Date(),
          $inc: { retryCount: 1 }
        };

        if (!result.success) {
          updateData.lastError = result.error;
        }

        await ScheduledSMS.findByIdAndUpdate(sms._id, updateData);
        
      } catch (error) {
        console.error(`Error processing SMS ${sms._id}:`, error);
      }
    }
  } catch (error) {
    console.error('SMS queue processing error:', error);
  }
};

const processAbsenteeNotifications = async () => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Find today's absences that haven't been notified
    const newAbsences = await Absent.find({
      date: {
        $gte: today,
        $lt: new Date(today.getTime() + 24 * 60 * 60 * 1000)
      },
      'notificationStatus.sent': { $ne: true }
    })
    .populate('student_id', 'fullName mobileNumber smsNumbers')
    .populate('subject_id', 'name subjects_abbr')
    .lean();

    console.log(`Processing ${newAbsences.length} new absences`);

    // Group absences by student
    const studentAbsences = new Map();
    
    for (const absence of newAbsences) {
      const studentId = absence.student_id?._id.toString();
      if (!studentAbsences.has(studentId)) {
        studentAbsences.set(studentId, {
          student: absence.student_id,
          date: absence.date,
          subjects: []
        });
      }
      studentAbsences.get(studentId).subjects.push({
        name: absence.subject_id?.name,
        subjects_abbr: absence.subject_id?.subjects_abbr
      });
    }

    // Process each student's absences
    for (const [studentId, data] of studentAbsences) {
      try {
        const { student, date, subjects } = data;
        const numbers = [
          student.mobileNumber,
          ...(student.smsNumbers || [])
        ].filter(num => num && num.startsWith('91'));

        if (numbers.length === 0) {
          console.warn(`No valid numbers found for student ${studentId}`);
          continue;
        }

        const message = generateAbsenteeMessage(student.fullName, date, subjects);

        // Create SMS records for each number
        for (const number of numbers) {
          await ScheduledSMS.create({
            mobileNumber: number,
            content: message,
            scheduledTime: new Date(),
            status: 'PENDING',
            metadata: {
              type: 'ABSENCE_NOTIFICATION',
              studentId,
              date: date
            }
          });
        }

        // Mark absences as notified
        await Absent.updateMany(
          { 
            student_id: studentId,
            date: {
              $gte: today,
              $lt: new Date(today.getTime() + 24 * 60 * 60 * 1000)
            }
          },
          { 
            'notificationStatus.sent': true,
            'notificationStatus.sentAt': new Date()
          }
        );

      } catch (error) {
        console.error(`Error processing absences for student ${studentId}:`, error);
      }
    }
  } catch (error) {
    console.error('Absentee notification processing error:', error);
  }
};

const initSMSScheduler = () => {
  // Process SMS queue every minute
  cron.schedule('* * * * *', processSMSQueue);

  // Process absences hourly during college hours (8 AM to 5 PM)
  cron.schedule('0 8-17 * * *', processAbsenteeNotifications);
};

export default initSMSScheduler;
