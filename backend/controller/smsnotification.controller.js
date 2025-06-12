import mongoose from 'mongoose';
import Absent from '../models/Absent.model.js';
import { sendSMS, generateAbsenteeMessage, generateFeeReceiptMessage, sendSMSBatch } from '../utils/sms.utils.js';

export const sendAbsenteesSMS = async (req, res) => {
    try {
        const { studentIds } = req.query;
        
        if (!studentIds) {
            return res.status(400).json({ message: 'No student IDs provided' });
        }

        const studentIdArray = studentIds.split(',')
            .filter(id => mongoose.Types.ObjectId.isValid(id));

        if (studentIdArray.length === 0) {
            return res.status(400).json({ message: 'No valid student IDs provided' });
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const results = [];
        const errors = [];

        for (const studentId of new Set(studentIdArray)) {
            try {
                const existingNotification = await Absent.findOne({
                    student_id: studentId,
                    date: { $gte: today, $lt: tomorrow },
                    'notificationStatus.sent': true
                });

                if (existingNotification) {
                    errors.push({ 
                        studentId, 
                        error: 'Notification already sent today',
                        lastSentAt: existingNotification.notificationStatus.sentAt
                    });
                    continue;
                }

                const absentData = await getTodayAbsenteesData(studentId);

                if (!absentData) {
                    errors.push({ studentId, error: 'No absences found for this student today' });
                    continue;
                }

                const message = generateAbsenteeMessage(
                    absentData.studentName,
                    absentData.date,
                    absentData.subjects
                );

                // Use only smsNumbers array for notifications
                const numbers = absentData.smsNumbers || [];

                if (numbers.length === 0) {
                    errors.push({ studentId, error: 'No SMS numbers found' });
                    continue;
                }

                const smsResults = await Promise.all(
                    numbers.map(number => sendSMS(number, message))
                );

                const transaction_id = Date.now().toString(36) + Math.random().toString(36).substr(2);

                // Update notification status with all recipients
                await Absent.updateMany(
                    {
                        student_id: studentId,
                        date: { $gte: today, $lt: tomorrow }
                    },
                    {
                        notificationStatus: {
                            sent: true,
                            sentAt: new Date(),
                            transaction_id,
                            recipients: numbers.map((number, index) => ({
                                number,
                                status: smsResults[index].success ? 'SUCCESS' : 'FAILED',
                                error: smsResults[index].error,
                                sentAt: new Date(),
                                transaction_id: `${transaction_id}-${index}`
                            }))
                        }
                    }
                );

                results.push({
                    studentId,
                    studentName: absentData.studentName,
                    numbersNotified: numbers,
                    smsResults
                });

            } catch (error) {
                console.error(`Error processing student ${studentId}:`, error);
                errors.push({ studentId, error: error.message });
            }
        }

        res.json({
            message: 'SMS notifications processed',
            totalProcessed: studentIdArray.length,
            successfulNotifications: results.length,
            results,
            errors: errors.length > 0 ? errors : undefined
        });

    } catch (error) {
        console.error('Error sending SMS:', error);
        res.status(500).json({
            message: 'Error sending SMS notifications',
            error: error.message
        });
    }
};

export const getTodayAbsentees = async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const absentRecords = await Absent.find({
            date: { $gte: today, $lt: tomorrow },
            is_deleted: false,
            is_disabled: false,
            'notificationStatus.sent': { $ne: true }
        })
        .populate('student_id', 'fullName smsNumbers') // Changed to include smsNumbers
        .populate('subject_id', 'name subjects_abbr')
        .populate('year_id', 'name')
        .populate('division_id', 'name')
        .lean();

        const groupedByStudent = absentRecords.reduce((acc, record) => {
            const key = record.student_id?._id.toString();
            if (!acc[key]) {
                acc[key] = {
                    studentId: record.student_id?._id,
                    studentName: record.student_id?.fullName || 'Unknown Student',
                    smsNumbers: record.student_id?.smsNumbers || [], // Changed to use smsNumbers
                    class: record.year_id?.name,
                    division: record.division_id?.name,
                    date: record.date,
                    subjects: []
                };
            }
            acc[key].subjects.push({
                name: record.subject_id?.name || 'Unknown Subject',
                subjects_abbr: record.subject_id?.subjects_abbr || record.subject_id?.name,
                time: `${record.startTime?.hours || 0}:${record.startTime?.minutes || 0}-${record.endTime?.hours || 0}:${record.endTime?.minutes || 0}`
            });
            return acc;
        }, {});

        // Update batch processing logic for multiple SMS numbers
        const smsQueue = [];
        for (const studentData of Object.values(groupedByStudent)) {
            if (!studentData.smsNumbers?.length || studentData.subjects.length === 0) continue;

            const uniqueSubjects = [...new Set(studentData.subjects.map(s => s.subjects_abbr || s.name))];
            const message = generateAbsenteeMessage(
                studentData.studentName,
                studentData.date,
                uniqueSubjects.join(', ')
            );

            // Add each SMS number to the queue
            for (const smsNumber of studentData.smsNumbers) {
                smsQueue.push({
                    studentId: studentData.studentId,
                    mobileNumber: smsNumber,
                    content: message
                });
            }
        }

        console.log(`Processing ${smsQueue.length} SMS messages...`);
        const { results, errors } = await sendSMSBatch(smsQueue);

        // Group results by studentId to handle multiple numbers per student
        const groupedResults = results.reduce((acc, result) => {
            if (!acc[result.studentId]) {
                acc[result.studentId] = [];
            }
            acc[result.studentId].push(result);
            return acc;
        }, {});

        // Process successful SMS results
        const updatePromises = Object.entries(groupedResults).map(async ([studentId, studentResults]) => {
            const transaction_id = Date.now().toString(36) + Math.random().toString(36).substr(2);
            
            // Create recipients array from all SMS results for this student
            const recipients = studentResults.map(result => ({
                number: result.mobileNumber,
                status: result.success ? 'SUCCESS' : 'FAILED',
                error: result.error,
                sentAt: new Date(),
                transaction_id: `${transaction_id}-${result.mobileNumber}`
            }));

            await Absent.updateMany(
                {
                    student_id: studentId,
                    date: { $gte: today, $lt: tomorrow }
                },
                {
                    $set: {
                        'notificationStatus.sent': true,
                        'notificationStatus.sentAt': new Date(),
                        'notificationStatus.transaction_id': transaction_id,
                        'notificationStatus.recipients': recipients
                    }
                }
            );
        });

        await Promise.all(updatePromises);

        res.json({
            totalAbsentees: Object.keys(groupedByStudent).length,
            totalAbsences: absentRecords.length,
            smsResults: results,
            batchErrors: errors,
            data: Object.values(groupedByStudent)
        });

    } catch (error) {
        console.error('Error in getTodayAbsentees:', error);
        res.status(500).json({
            message: 'Error processing absentee notifications',
            error: error.message
        });
    }
};

const getTodayAbsenteesData = async (studentId) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const absentRecords = await Absent.find({
        student_id: studentId,
        date: {
            $gte: today,
            $lt: tomorrow
        },
        is_deleted: false
    })
    .populate('student_id', 'fullName smsNumbers')
    .populate('subject_id', 'name subjects_abbr')
    .lean();

    if (absentRecords.length === 0) return null;

    const firstRecord = absentRecords[0];
    return {
        studentName: firstRecord.student_id?.fullName,
        smsNumbers: firstRecord.student_id?.smsNumbers || [],
        date: firstRecord.date,
        subjects: absentRecords.map(record => ({
            name: record.subject_id?.name,
            subjects_abbr: record.subject_id?.subjects_abbr || record.subject_id?.name
        }))
    };
};
