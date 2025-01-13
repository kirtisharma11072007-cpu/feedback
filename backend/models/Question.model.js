import mongoose from "mongoose";
const questionSchema = new mongoose.Schema({
  question_text: { type: String, required: true },
});

const Question = mongoose.model("Question", questionSchema);

export default Question;