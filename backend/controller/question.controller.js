import mongoose from "mongoose";

const Question = mongoose.model("Question");
export const createQuestion = async (req, res) => {
    try {
        const question = new Question({
            question_text: req.body.question_text
        });
        const newQuestion = await question.save();
        res.status(201).json(newQuestion);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};


export const getQuestions = async (req, res) => {
    try {
        const questions = await Question.find();
        res.json(questions);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }

}