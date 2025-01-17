import mongoose from "mongoose";
import { commonOptionsSchema } from "./Metadata.model.js";

const questionSchema = new mongoose.Schema({
  question_text: { type: String, required: true },
  ...commonOptionsSchema.obj
});

const Question = mongoose.model("Question", questionSchema);

export default Question;