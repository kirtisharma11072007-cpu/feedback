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

                const numbers = [
                    absentData.mobileNumber,
                    absentData.fatherNumber,
                    absentData.motherNumber
                ].filter(num => num && num.length >= 10);

                if (numbers.length === 0) {
                    errors.push({ studentId, error: 'No valid contact numbers found' });
                    continue;
                }

                const smsResults = await Promise.all(
                    numbers.map(number => sendSMS(number, message))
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
            'notificationStatus.sent': { $ne: true } // Only get records not yet notified
        })
        .populate('student_id', 'fullName mobileNumber fatherNumber motherNumber')
        .populate('subject_id', 'name subjects_abbr')
        .populate('year_id', 'name')
        .populate('division_id', 'name')
        .lean();

        // Group by student
        const groupedByStudent = absentRecords.reduce((acc, record) => {
            const key = record.student_id?._id.toString();
            if (!acc[key]) {
                acc[key] = {
                    studentId: record.student_id?._id,
                    studentName: record.student_id?.fullName || 'Unknown Student',
                    mobileNumber: record.student_id?.mobileNumber,
                    fatherNumber: record.student_id?.fatherNumber,
                    motherNumber: record.student_id?.motherNumber,
                    class: record.year_id?.name,
                    division: record.division_id?.name,
                    date: record.date,
                    subjects: []
                };
            }
            acc[key].subjects.push({
                name: record.subject_id?.name || 'Unknown Subject',
                subjects_abbr: record.subject_id?.subjects_abbr || record.subject_id?.name, // Using subjects_abbr
                time: `${record.startTime?.hours || 0}:${record.startTime?.minutes || 0}-${record.endTime?.hours || 0}:${record.endTime?.minutes || 0}`
            });
            return acc;
        }, {});

        // Update batch processing logic
        const smsQueue = [];
        for (const studentData of Object.values(groupedByStudent)) {
            if (!studentData.mobileNumber || studentData.subjects.length === 0) continue;

            const uniqueSubjects = [...new Set(studentData.subjects.map(s => s.subjects_abbr || s.name))];
            const message = generateAbsenteeMessage(
                studentData.studentName,
                studentData.date,
                uniqueSubjects.join(', ')
            );

            smsQueue.push({
                studentId: studentData.studentId,
                mobileNumber: studentData.mobileNumber,
                content: message
            });
        }

        console.log(`Processing ${smsQueue.length} SMS messages...`);
        const { results, errors } = await sendSMSBatch(smsQueue);

        // Process successful SMS results
        const successfulSends = results.filter(result => result.success);
        if (successfulSends.length > 0) {
            const updatePromises = successfulSends.map(async (result) => {
                await Absent.updateMany(
                    {
                        student_id: result.studentId,
                        date: { $gte: today, $lt: tomorrow }
                    },
                    {
                        $set: {
                            'notificationStatus.sent': true,
                            'notificationStatus.sentAt': new Date(),
                            'notificationStatus.recipients': [{
                                number: result.mobileNumber,
                                status: 'SUCCESS',
                                sentAt: new Date()
                            }]
                        }
                    }
                );
            });

            await Promise.all(updatePromises);
        }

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
    .populate('student_id', 'fullName mobileNumber fatherNumber motherNumber')
    .populate('subject_id', 'name subjects_abbr')  // Changed to include subjects_abbr
    .lean();

    if (absentRecords.length === 0) return null;

    const firstRecord = absentRecords[0];
    return {
        studentName: firstRecord.student_id?.fullName,
        mobileNumber: firstRecord.student_id?.mobileNumber,
        fatherNumber: firstRecord.student_id?.fatherNumber,
        motherNumber: firstRecord.student_id?.motherNumber,
        date: firstRecord.date,
        subjects: absentRecords.map(record => ({
            name: record.subject_id?.name,
            subjects_abbr: record.subject_id?.subjects_abbr || record.subject_id?.name  // Using subjects_abbr
        }))
    };
};
