import cron from 'node-cron';
import ScheduledSMS from '../models/ScheduledSMS.js';
import Absent from '../models/Absent.model.js';
import { sendSMS, generateAbsenteeMessage } from '../utils/sms.utils.js';

const initSMSScheduler = () => {
    // Check for pending SMS every minute
    cron.schedule('* * * * *', async () => {
        try {
            // Process scheduled SMS messages
            await processScheduledSMS();
            
            // Process absent notifications
            await processAbsentNotifications();
        } catch (error) {
            console.error('SMS scheduler error:', error);
        }
    });
};

const processScheduledSMS = async () => {
    const pendingSMS = await ScheduledSMS.find({
        status: 'PENDING',
        scheduledTime: { $lte: new Date() },
        retryCount: { $lt: 3 }
    });

    for (const sms of pendingSMS) {
        try {
            const result = await sendSMS(sms.mobileNumber, sms.content);
            
            if (result.success) {
                sms.status = 'SENT';
            } else {
                sms.status = 'FAILED';
                sms.lastError = result.error;
                sms.retryCount += 1;
            }
            
            sms.lastAttempt = new Date();
            await sms.save();
        } catch (error) {
            console.error(`Error processing scheduled SMS ${sms._id}:`, error);
        }
    }
};

const processAbsentNotifications = async () => {
    try {
        const unnotifiedAbsences = await Absent.find({
            'notificationStatus.sent': false,
            is_deleted: false
        })
        .populate('student_id', 'firstName surName mobileNumber')
        .populate('subject_id', 'name subjects_abbr')
        .lean();

        const groupedAbsences = unnotifiedAbsences.reduce((acc, absence) => {
            const studentId = absence.student_id?._id.toString();
            const dateKey = new Date(absence.date).toISOString().split('T')[0];
            const key = `${studentId}-${dateKey}`;
            
            if (!acc[key]) {
                acc[key] = {
                    studentId,
                    date: absence.date,
                    student: absence.student_id,
                    subjects: [],
                    absenceIds: []
                };
            }
            
            acc[key].subjects.push({
                name: absence.subject_id?.name,
                subjects_abbr: absence.subject_id?.subjects_abbr
            });
            acc[key].absenceIds.push(absence._id);
            
            return acc;
        }, {});

        // Process all notifications without delays
        const promises = Object.entries(groupedAbsences).map(async ([key, data]) => {
            try {
                if (!data.student?.mobileNumber) {
                    console.log(`No mobile number found for student ${data.studentId}`);
                    return;
                }

                const message = generateAbsenteeMessage(
                    `${data.student.firstName} ${data.student.surName}`,
                    data.date,
                    data.subjects
                );

                const transaction_id = Date.now().toString(36) + Math.random().toString(36).substr(2);
                const smsResults = await Promise.all(
                    data.student.smsNumbers.map(number => sendSMS(number, message))
                );

                await Absent.updateMany(
                    { _id: { $in: data.absenceIds } },
                    {
                        notificationStatus: {
                            sent: true,
                            sentAt: new Date(),
                            transaction_id,
                            recipients: smsResults.map((result, index) => ({
                                number: data.student.smsNumbers[index],
                                status: result.success ? 'SUCCESS' : 'FAILED',
                                error: result.error,
                                sentAt: new Date(),
                                transaction_id: `${transaction_id}-${index}`
                            }))
                        }
                    }
                );
            } catch (error) {
                console.error(`Error processing notifications for ${key}:`, error);
            }
        });

        await Promise.all(promises);

    } catch (error) {
        console.error('Error processing absent notifications:', error);
    }
};

export default initSMSScheduler;
export default initSMSScheduler;
