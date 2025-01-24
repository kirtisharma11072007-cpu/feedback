import mongoose from "mongoose";

import Feedback from "../models/Feedback.model.js";
import { Student } from "../models/Registers.model.js";
import Question from "../models/Question.model.js";
import { initializeMetadata, updateDocumentMetadata } from './metadata.controller.js';

export const getFeedbacks = async (req, res) => {
    try {
        const { branch_id, year_id, division_id } = req.query;
        const query = {
            is_deleted: { $ne: true },
            ...(branch_id && { branch_id: new mongoose.Types.ObjectId(branch_id) }),
            ...(year_id && { year_id: new mongoose.Types.ObjectId(year_id) }),
            ...(division_id && { division_id: new mongoose.Types.ObjectId(division_id) })
        };

        const feedbacks = await Feedback.find(query)
            .populate('branch_id', 'name')
            .populate('year_id', 'name')
            .populate('division_id', 'name')
            .populate('student_id', 'name rollNo universityRollNo')
            .populate('feedback.subject_id', 'name')
            .populate('feedback.teacher_id', 'name')
            .lean(); // Convert to plain JS objects

        // Process feedbacks to handle multiple teachers
        const processedFeedbacks = feedbacks.map(feedback => {
            const validFeedback = feedback.feedback.map(fb => ({
                subject_id: fb.subject_id,
                subject_name: fb.subject_id?.name || 'Unknown Subject',
                teacher_id: fb.teacher_id,
                teacher_name: fb.teacher_id?.name || 'Unknown Teacher',
                ratings: Array.isArray(fb.ratings) ? fb.ratings : [],
                total_rating: Array.isArray(fb.ratings)
                    ? fb.ratings.reduce((sum, r) => sum + (r?.rating || 0), 0)
                    : 0
            }));

            return {
                _id: feedback._id,
                student_id: feedback.student_id,
                branch: feedback.branch_id?.name || 'Unknown Branch',
                year: feedback.year_id?.name || 'Unknown Year',
                division: feedback.division_id?.name || 'Unknown Division',
                feedback: validFeedback,
                additional_feedback: feedback.additional_feedback
            };
        });

        res.json(processedFeedbacks);
    } catch (error) {
        console.error("Error fetching feedbacks:", error);
        res.status(500).json({
            message: "Error fetching feedbacks",
            error: error.message
        });
    }
};

export const getFeedbackStatistics = async (req, res) => {
    try {
        const { facultyName, branch, subject, division } = req.query;

        let query = {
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

        const student = await Student.findOne({ rollNo: student_id });
        if (!student) {
            return res.status(404).json({ message: "Student not found" });
        }

        // Create simplified metadata for student feedback
        const metadata = {
            created_by: student._id,
            created_at: new Date(),
            modified_by: student._id,
            modified_at: new Date()
        };

        const isValidFeedback = feedback.every(fb =>
            fb.subject_id &&
            fb.teacher_id &&
            Array.isArray(fb.ratings) &&
            fb.ratings.every(r => r.question && r.rating >= 1 && r.rating <= 5)
        );

        if (!isValidFeedback) {
            return res.status(400).json({
                message: "Invalid feedback format. Please check the ratings data."
            });
        }

        const subjectTeacherPairs = new Set();
        const hasDuplicates = feedback.some(fb => {
            const pair = `${fb.subject_id}-${fb.teacher_id}`;
            if (subjectTeacherPairs.has(pair)) return true;
            subjectTeacherPairs.add(pair);
            return false;
        });

        if (hasDuplicates) {
            return res.status(400).json({
                message: "Duplicate subject-teacher combination found"
            });
        }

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
            additional_feedback,
            metadata,
        });

        await newFeedback.save();

        const populatedFeedback = await Feedback.findById(newFeedback._id)
            .populate('student_id', 'name rollNo')
            .populate('branch_id', 'name')
            .populate('year_id', 'name')
            .populate('division_id', 'name')
            .populate('batch_id', 'name')
            .populate('feedback.subject_id', 'name')
            .populate('feedback.teacher_id', 'name');

        res.status(201).json({
            message: "Feedback saved successfully",
            feedback: populatedFeedback
        });

    } catch (error) {
        console.error("Error saving feedback:", error);
        res.status(500).json({
            message: "Error saving feedback",
            error: error.message
        });
    }
}

export const deleteFeedback = async (req, res) => {
    try {
        const feedback = await Feedback.findById(req.params.id);
        if (!feedback) {
            return res.status(404).json({ message: "Feedback not found" });
        }

        const updatedMetadata = updateDocumentMetadata(req, feedback.metadata);

        const updatedFeedback = await Feedback.findByIdAndUpdate(
            req.params.id,
            {
                is_deleted: true,
                is_disabled: true,
                deletion_date: new Date(),
                metadata: updatedMetadata
            },
            { new: true }
        );

        res.status(200).json({ message: "Feedback disabled successfully" });
    } catch (error) {
        console.error("Error disabling feedback:", error);
        res.status(500).json({ message: "Error disabling feedback", error: error.message });
    }
}

export const getJustifiedFeedback = async (req, res) => {
    try {
        const { facultyId, branchId, subjectId, divisionId, yearId, batchId } = req.query;

        const students = await Student.find({
            branch_id: branchId,
            year_id: yearId,
            division_id: divisionId,
            batch_id: batchId
        }).select('rollNo name');

        const feedbacks = await Feedback.find({
            'feedback.teacher_id': facultyId,
            'feedback.subject_id': subjectId,
            branch_id: branchId,
            year_id: yearId,
            division_id: divisionId,
            batch_id: batchId
        }).populate('student_id', 'rollNo name');

        const questions = await Question.find().sort('order');

        const questionRatings = questions.map(q => ({
            question: q.question_text,
            ratings: students.map(student => {
                const studentFeedback = feedbacks.find(f =>
                    f.student_id._id.toString() === student._id.toString()
                );

                if (!studentFeedback) return 0;

                const subjectFeedback = studentFeedback.feedback.find(fb =>
                    fb.subject_id.toString() === subjectId &&
                    fb.teacher_id.toString() === facultyId
                );

                if (!subjectFeedback) return 0;

                const rating = subjectFeedback.ratings.find(r =>
                    r.question === q.question_text
                );

                return rating ? rating.rating : 0;
            })
        }));

        res.json({
            students,
            questionRatings
        });

    } catch (error) {
        console.error('Error getting justified feedback:', error);
        res.status(500).json({
            message: 'Error getting justified feedback',
            error: error.message
        });
    }
};

export const getSuggestionsFeedback = async (req, res) => {
    try {
        const feedbacks = await Feedback.find({
            additional_feedback: { $exists: true, $ne: "" }
        })
            .populate('student_id', 'rollNo name')
            .populate('branch_id', 'name')
            .populate('year_id', 'name')
            .populate('division_id', 'name');

        const suggestions = feedbacks.map(feedback => ({
            rollNo: feedback.student_id.rollNo,
            name: feedback.student_id.name,
            classDetails: `Branch: ${feedback.branch_id.name}, Year: ${feedback.year_id.name}, Division: ${feedback.division_id.name}`,
            suggestion: feedback.additional_feedback
        }));

        res.json(suggestions);
    } catch (error) {
        console.error('Error getting suggestions feedback:', error);
        res.status(500).json({
            message: 'Error getting suggestions feedback',
            error: error.message
        });
    }
};
