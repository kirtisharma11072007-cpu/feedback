// routes/subjectRoutes.js
const express = require('express');
const router = express.Router();
const Subject = require('../models/Subject');

router.get('/:id', async (req, res) => {
  const subject = await Subject.findById(req.params.id);
  res.json(subject);
});

router.get('/', async (req, res) => {
  const { branch, year } = req.query;
  console.log(branch, year,13);

  try {
    const subjects = await Subject.find({ branch, year });
    console.log(subjects);
    res.json(subjects);
  } catch (error) {
    console.error('Error fetching subjects:', error);
    res.status(500).send('Server Error');
  }
});

router.post('/', async (req, res) => {
  const subject = new Subject(req.body);
  await subject.save();
  res.status(201).json(subject);
});

router.put('/:id', async (req, res) => {
  const subject = await Subject.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(subject);
});

router.delete('/:id', async (req, res) => {
  await Subject.findByIdAndDelete(req.params.id);
  res.status(204).send();
});

module.exports = router;
