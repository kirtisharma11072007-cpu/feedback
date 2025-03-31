import mongoose from "mongoose";
import Feedback from "../models/Feedback.model.js";
import Registers from "../models/Registers.model.js";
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
            .populate({
                path: 'student_id',
                select: 'firstName surName rollNumber universityRollNumber fullName'
            })
            .populate('branch_id', 'name')
            .populate('year_id', 'name')
            .populate('division_id', 'name')
            .populate('batch_id', 'name')
            .populate({
                path: 'feedback.subject_id',
                select: 'name subject_code'
            })
            .populate({
                path: 'feedback.teacher_id',
                select: 'firstName surName displayName'
            })
            .lean();

        const processedFeedbacks = feedbacks.map(feedback => {
            return {
                _id: feedback._id,
                student_id: {
                    rollNo: feedback.student_id?.rollNumber || 'NA',
                    name: feedback.student_id?.fullName || `${feedback.student_id?.firstName || ''} ${feedback.student_id?.surName || ''}`.trim() || 'NA',
                    universityRollNo: feedback.student_id?.universityRollNumber || 'NA'
                },
                branch: feedback.branch_id?.name || 'NA',
                year: feedback.year_id?.name || 'NA',
                division: feedback.division_id?.name || 'NA',
                batch: feedback.batch_id?.name || 'NA',
                feedback: (feedback.feedback || []).map(fb => ({
                    subject_name: fb.subject_id?.name || 'NA',
                    teacher_name: fb.teacher_id?.displayName || `${fb.teacher_id?.firstName || ''} ${fb.teacher_id?.surName || ''}`.trim() || 'NA',
                    subject_id: {
                        _id: fb.subject_id?._id,
                        name: fb.subject_id?.name || 'NA',
                        subject_code: fb.subject_id?.subject_code || 'NA'
                    },
                    ratings: fb.ratings || []
                })),
                additional_feedback: feedback.additional_feedback || ''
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
            return res.status(400).json({
                message: "Invalid request data",
                details: "Missing student_id or feedback data"
            });
        }

        // Find all questions first
        const questions = await Question.find({ is_deleted: false });
        if (!questions.length) {
            return res.status(400).json({ message: "No questions found in the system" });
        }

        // Create question map for easy lookup
        const questionMap = new Map(
            questions.map(q => [q.question_text, q])
        );

        // Find and validate student
        let student;
        if (req.admin?.role === 'student') {
            student = await Registers.findById(req.admin.adminId)
                .populate('branch_id')
                .populate('year_id')
                .populate('division_id')
                .populate('batch_id');
        } else {
            student = await Registers.findOne({ rollNumber: student_id })
                .populate('branch_id')
                .populate('year_id')
                .populate('division_id')
                .populate('batch_id');
        }

        if (!student) {
            return res.status(404).json({ message: "Student not found" });
        }

        // Validate feedback entries
        const subjectTeacherPairs = new Set();
        const validatedFeedback = [];

        for (const fb of feedback) {
            if (!fb.subject_id || !fb.teacher_id || !Array.isArray(fb.ratings)) {
                return res.status(400).json({
                    message: "Invalid feedback entry structure",
                    details: `Missing required fields for subject ${fb.subject_id}`
                });
            }

            const pair = `${fb.subject_id}-${fb.teacher_id}`;
            if (subjectTeacherPairs.has(pair)) {
                continue; // Skip duplicate subject-teacher pairs
            }
            subjectTeacherPairs.add(pair);

            // Convert ratings to include question_id
            const validRatings = [];
            const missingRatings = [];

            for (const rating of fb.ratings) {
                const question = questionMap.get(rating.question);
                if (!question) {
                    missingRatings.push(rating.question);
                    continue;
                }

                if (!rating.rating || rating.rating < 1 || rating.rating > 5) {
                    missingRatings.push(rating.question);
                    continue;
                }

                validRatings.push({
                    question_id: question._id,
                    question_text: rating.question,
                    rating: rating.rating
                });
            }

            if (missingRatings.length > 0) {
                return res.status(400).json({
                    message: `Missing or invalid ratings for subject ${fb.subject_id}`,
                    details: {
                        subject_id: fb.subject_id,
                        missingQuestions: missingRatings
                    }
                });
            }

            validatedFeedback.push({
                subject_id: new mongoose.Types.ObjectId(fb.subject_id),
                teacher_id: new mongoose.Types.ObjectId(fb.teacher_id),
                ratings: validRatings
            });
        }

        if (!validatedFeedback.length) {
            return res.status(400).json({
                message: "No valid feedback entries found",
                details: "Please provide ratings for at least one subject-teacher pair"
            });
        }

        const metadata = initializeMetadata(req);

        // Create and save feedback
        const newFeedback = new Feedback({
            student_id: student._id,
            branch_id: student.branch_id?._id,
            year_id: student.year_id?._id,
            division_id: student.division_id?._id,
            batch_id: student.batch_id?._id,
            feedback: validatedFeedback,
            additional_feedback,
            metadata,
            is_disabled: false,
            is_deleted: false
        });

        await newFeedback.save();

        const populatedFeedback = await Feedback.findById(newFeedback._id)
            .populate('student_id', 'firstName surName rollNumber')
            .populate('branch_id', 'name')
            .populate('year_id', 'name')
            .populate('division_id', 'name')
            .populate('batch_id', 'name')
            .populate('feedback.subject_id', 'name')
            .populate('feedback.teacher_id', 'firstName surName')
            .populate('feedback.ratings.question_id', 'question_text');

        res.status(201).json({
            message: "Feedback submitted successfully",
            feedback: populatedFeedback
        });
    } catch (error) {
        console.error("Error creating feedback:", error);
        res.status(500).json({
            message: "Unable to create feedback",
            error: error.message
        });
    }
}

export const getJustifiedFeedback = async (req, res) => {
    try {
        const { facultyId, branchId, subjectId, divisionId, yearId, batchId } = req.query;

        // Build query object
        const query = {
            is_deleted: false,
            'feedback.teacher_id': new mongoose.Types.ObjectId(facultyId),
            branch_id: new mongoose.Types.ObjectId(branchId),
            division_id: new mongoose.Types.ObjectId(divisionId),
            year_id: new mongoose.Types.ObjectId(yearId),
            batch_id: new mongoose.Types.ObjectId(batchId)
        };

        const feedbacks = await Feedback.find(query)
            .populate('student_id', 'name rollNo')
            .populate('feedback.subject_id', 'name')
            .populate('feedback.teacher_id', 'name')
            .lean();

        if (!feedbacks.length) {
            return res.status(404).json({ message: 'No feedback found for given criteria' });
        }

        // Process feedbacks to get justified report format
        const questionRatings = [];
        const students = [];

        feedbacks.forEach(feedback => {
            const student = {
                _id: feedback.student_id._id,
                name: feedback.student_id.name,
                rollNo: feedback.student_id.rollNo
            };
            students.push(student);

            feedback.feedback.forEach(fb => {
                if (fb.subject_id._id.toString() === subjectId) {
                    fb.ratings.forEach((rating, idx) => {
                        if (!questionRatings[idx]) {
                            questionRatings[idx] = {
                                question: rating.question_text,
                                ratings: []
                            };
                        }
                        questionRatings[idx].ratings.push(rating.rating);
                    });
                }
            });
        });

        res.json({
            students: students,
            questionRatings: questionRatings
        });

    } catch (error) {
        console.error('Error getting justified feedback:', error);
        res.status(500).json({
            message: 'Error getting justified feedback',
            error: error.message
        });
    }
};

export const deleteFeedback = async (req, res) => {
    try {
        let feedbackIds;

        // Handle both single and bulk deletions
        if (req.params.id) {
            feedbackIds = [req.params.id];
        } else if (req.body.feedbackIds && Array.isArray(req.body.feedbackIds)) {
            feedbackIds = req.body.feedbackIds;
        } else {
            return res.status(400).json({ message: 'Invalid feedback IDs provided' });
        }

        // Validate all IDs
        const validIds = feedbackIds.every(id => mongoose.Types.ObjectId.isValid(id));
        if (!validIds) {
            return res.status(400).json({ message: 'Invalid feedback ID format' });
        }

        const metadata = updateDocumentMetadata(req, {});

        // Update all feedbacks
        const result = await Feedback.updateMany(
            {
                _id: { $in: feedbackIds },
                is_deleted: { $ne: true } // Only update non-deleted records
            },
            {
                $set: {
                    is_deleted: true,
                    is_disabled: true,
                    deletion_date: new Date(),
                    metadata: metadata
                }
            }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({
                message: 'No matching feedback records found',
                modifiedCount: 0
            });
        }

        res.status(200).json({
            message: 'Feedback(s) deleted successfully',
            modifiedCount: result.modifiedCount
        });
    } catch (error) {
        console.error('Error deleting feedback:', error);
        res.status(500).json({
            message: 'Error deleting feedback',
            error: error.message
        });
    }
};

export const getSuggestionsFeedback = async (req, res) => {
    try {
        const feedbacks = await Feedback.find({
            additional_feedback: { $exists: true, $ne: "" }
        })
            .populate('student_id')
            .populate('branch_id', 'name')
            .populate('year_id', 'name')
            .populate('division_id', 'name');

        const suggestions = feedbacks.map(feedback => ({
            rollNo: feedback.student_id?.rollNumber || 'N/A',
            name: `${feedback.student_id?.firstName || ''} ${feedback.student_id?.surName || ''}`.trim() || 'N/A',
            classDetails: `Branch: ${feedback.branch_id?.name || 'N/A'}, Year: ${feedback.year_id?.name || 'N/A'}, Division: ${feedback.division_id?.name || 'N/A'}`,
            suggestion: feedback.additional_feedback || ''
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


export const getFacultyTotalFeedback = async (req, res) => {
    try {
        const feedbacks = await Feedback.find({
            is_deleted: { $ne: true },
            is_disabled: { $ne: true }
        })
            .populate('feedback.teacher_id', 'fullName')
            .lean();

        const questions = await Question.find({
            is_deleted: false
        }).lean();

        // Group feedbacks by faculty
        const facultyFeedbacks = {};

        feedbacks.forEach(feedback => {
            feedback.feedback.forEach(fb => {
                const facultyId = fb.teacher_id._id.toString();
                const facultyName = fb.teacher_id.fullName;

                if (!facultyFeedbacks[facultyId]) {
                    facultyFeedbacks[facultyId] = {
                        facultyId,
                        facultyName,
                        ratings: questions.map(q => ({
                            question: q.question_text,
                            rating1: 0,
                            rating2: 0,
                            rating3: 0,
                            rating4: 0,
                            rating5: 0,
                            totalResponses: 0
                        }))
                    };
                }

                fb.ratings.forEach((rating, index) => {
                    if (index < questions.length && rating.rating >= 1 && rating.rating <= 5) {
                        facultyFeedbacks[facultyId].ratings[index][`rating${rating.rating}`]++;
                        facultyFeedbacks[facultyId].ratings[index].totalResponses++;
                    }
                });
            });
        });

        const result = Object.values(facultyFeedbacks);

        res.json(result);
    } catch (error) {
        console.error("Error getting faculty total feedback:", error);
        res.status(500).json({
            message: "Error getting faculty total feedback",
            error: error.message
        });
    }
};