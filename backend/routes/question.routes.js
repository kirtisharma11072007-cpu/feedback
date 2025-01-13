// routes/questionRoutes.js
import express from "express";

import {
  createQuestion,
  getQuestions,
} from "../controller/question.controller.js";

const router = express.Router();

router.get('/', getQuestions);

router.post('/', createQuestion);

export default router;