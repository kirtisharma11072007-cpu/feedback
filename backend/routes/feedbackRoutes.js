// routes/feedbackRoutes.js
const express = require('express');
const router = express.Router();
const Feedback = require('../models/Feedback');

router.get('/', async (req, res) => {
  const feedback = await Feedback.find()
    .populate('student_id')
    .populate('subject_id')
    .populate('teacher_id');
  res.json(feedback);
});

router.get('/student/:studentId', async (req, res) => {
  const feedback = await Feedback.find({ student_id: req.params.studentId });
  res.json(feedback);
});

router.post('/', async (req, res) => {
  const feedback = new Feedback(req.body);
  await feedback.save();
  res.status(201).json(feedback);
});

router.delete('/:id', async (req, res) => {
  await Feedback.findByIdAndDelete(req.params.id);
  res.status(204).send();
});

module.exports = router;
