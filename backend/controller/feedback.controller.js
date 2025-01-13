import mongoose from "mongoose";

import Feedback from "../models/Feedback.model.js";
import { Student } from "../models/Registers.model.js";
import Question from "../models/Question.model.js";
import excel from "exceljs";



export const getFeedbacks = async (req, res) => {
    try {
        const feedbacks = await Feedback.find()
            .populate("subject_id")
            .populate("teacher_id")
            .populate("student_id");
        res.json(feedbacks);
    } catch (error) {
        console.error("Error fetching feedbacks:", error);
        res.status(500).json({ message: "Error fetching feedbacks", error: error.message });
    }
};



export const getFeedbackStatistics = async (req, res) => {
    try {
        const { facultyName, branch, subject, division } = req.query;

        let query = {
            // Add conditions to exclude deleted or disabled feedback
            is_deleted: { $ne: true },
            is_disabled: { $ne: true }
        };

        if (facultyName) {
            query["feedback.teacher_id"] = new mongoose.Types.ObjectId(facultyName);
        }
        if (subject) {
            query["feedback.subject_id"] = new mongoose.Types.ObjectId(subject);
        }
        if (branch) {
            query["branch_id"] = new mongoose.Types.ObjectId(branch);
        }
        if (division) {
            query["division_id"] = new mongoose.Types.ObjectId(division);
        }

        const feedbacks = await Feedback.find(query)
            .populate("feedback.teacher_id", "name")
            .populate("feedback.subject_id", "name")
            .populate("branch_id", "name")
            .populate("division_id", "name");

        const questions = await Question.find();

        const statistics = {
            facultyName: facultyName ? feedbacks[0]?.feedback[0]?.teacher_id?.name : "All Faculty",
            details: "",
            ratings: questions.map(q => ({
                question: q.question_text,
                rating1: 0,
                rating2: 0,
                rating3: 0,
                rating4: 0,
                rating5: 0,
            }))
        };

        feedbacks.forEach(feedback => {
            feedback.feedback.forEach(fb => {
                if ((!facultyName || fb.teacher_id._id.toString() === facultyName) &&
                    (!subject || fb.subject_id._id.toString() === subject)) {
                    fb.ratings.forEach((rating, index) => {
                        if (index < statistics.ratings.length) {
                            statistics.ratings[index][`rating${rating.rating}`]++;
                        }
                    });
                }
            });
        });

        res.json(statistics);
    } catch (error) {
        console.error("Error getting feedback statistics:", error);
        res.status(500).json({
            message: "Error getting feedback statistics",
            error: error.message,
        });
    }
}

export const getFacultyByFacultyId = async (req, res) => {
    try {
        const faculty = await Register.find({ role: "teacher" }).select(
            "name branch division"
        );
        res.json(faculty);
    } catch (error) {
        res
            .status(500)
            .json({ message: "Error fetching faculty", error: error.message });
    }
}

export const getFeedbackByStudentId = async (req, res) => {
    try {
        const feedback = await Feedback.find({ student_id: req.params.studentId });
        res.json(feedback);
    } catch (error) {
        console.error("Error fetching feedback by student ID:", error);
        res.status(500).json({ message: "Error fetching feedback", error: error.message });
    }
}


export const createFeedback = async (req, res) => {
    try {
        const { student_id, feedback, additional_feedback } = req.body;

        if (!student_id || !feedback || !Array.isArray(feedback)) {
            return res.status(400).json({ message: "Invalid request data" });
        }

        // Find student by roll number to get their details
        const student = await Student.findOne({ rollNo: student_id });
        if (!student) {
            return res.status(404).json({ message: "Student not found" });
        }

        // Create new feedback with all required IDs
        const newFeedback = new Feedback({
            student_id: student._id,
            branch_id: student.branch_id,
            year_id: student.year_id,
            division_id: student.division_id,
            batch_id: student.batch_id,
            feedback: feedback.map(fb => ({
                subject_id: new mongoose.Types.ObjectId(fb.subject_id),
                teacher_id: new mongoose.Types.ObjectId(fb.teacher_id),
                ratings: fb.ratings
            })),
            additional_feedback
        });

        await newFeedback.save();

        res.status(201).json({
            message: "Feedback saved successfully",
            feedback: newFeedback
        });
    } catch (error) {
        console.error("Error saving feedback:", error);
        res.status(500).json({
            message: "Error saving feedback",
            error: error.message
        });
    }
}

export const downloadFeedbacks = async (req, res) => {
    try {
        const feedbacks = await Feedback.find({
            is_deleted: { $ne: true },
            is_disabled: { $ne: true }
        })
            .populate('student_id', 'name rollNo universityRollNo')
            .populate('branch_id', 'name')
            .populate('year_id', 'name')
            .populate('division_id', 'name')
            .populate('batch_id', 'name')
            .populate('feedback.subject_id', 'name')
            .populate('feedback.teacher_id', 'name');

        const workbook = new excel.Workbook();
        const worksheet = workbook.addWorksheet('Feedback Reports');

        worksheet.columns = [
            { header: 'Student Name', key: 'studentName', width: 20 },
            { header: 'Roll No', key: 'rollNo', width: 15 },
            { header: 'University Roll No', key: 'univRollNo', width: 20 },
            { header: 'Branch', key: 'branch', width: 15 },
            { header: 'Year', key: 'year', width: 10 },
            { header: 'Division', key: 'division', width: 10 },
            { header: 'Batch', key: 'batch', width: 10 },
            { header: 'Subject', key: 'subject', width: 20 },
            { header: 'Teacher', key: 'teacher', width: 20 },
            { header: 'Average Rating', key: 'avgRating', width: 15 },
            { header: 'Submission Date', key: 'date', width: 20 },
            { header: 'Additional Feedback', key: 'additionalFeedback', width: 30 },
        ];

        feedbacks.forEach(feedback => {
            feedback.feedback.forEach(fb => {
                const avgRating = fb.ratings.reduce((acc, curr) => acc + curr.rating, 0) / fb.ratings.length;

                worksheet.addRow({
                    studentName: feedback.student_id?.name || 'N/A',
                    rollNo: feedback.student_id?.rollNo || 'N/A',
                    univRollNo: feedback.student_id?.universityRollNo || 'N/A',
                    branch: feedback.branch_id?.name || 'N/A',
                    year: feedback.year_id?.name || 'N/A',
                    division: feedback.division_id?.name || 'N/A',
                    batch: feedback.batch_id?.name || 'N/A',
                    subject: fb.subject_id?.name || 'N/A',
                    teacher: fb.teacher_id?.name || 'N/A',
                    avgRating: avgRating.toFixed(2),
                    date: new Date(feedback.submitted_at).toLocaleDateString(),
                    additionalFeedback: feedback.additional_feedback || 'N/A',
                });
            });
        });

        // Style the header row
        worksheet.getRow(1).font = { bold: true };
        worksheet.getRow(1).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFE0E0E0' }
        };

        // Set response headers
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename=feedback_reports.xlsx');

        // Write to response
        await workbook.xlsx.write(res);
        res.end();
    } catch (error) {
        console.error('Error generating report:', error);
        res.status(500).json({ message: 'Error generating report', error: error.message });
    }
}

export const deleteFeedback = async (req, res) => {
    try {
        await Feedback.findByIdAndDelete(req.params.id);
        res.status(204).send();
    }
    catch (error) {
        console.error("Error deleting feedback:", error);
        res.status(500).json({ message: "Error deleting feedback", error: error.message });
    }
}
