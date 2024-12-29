// routes/teacherRoutes.js
const express = require('express');
const router = express.Router();
const Teacher = require('../models/Teacher');

router.get('/', async (req, res) => {
  const teachers = await Teacher.find().populate('subject_id');
  res.json(teachers);
});


router.post("/bySectionBranchYear", async (req, res) => {
  const { branch, section, year } = req.body;
   console.log(req.body,14,"varun");
  // Validate input
  if (!branch || !section || !year) {
    return res.status(400).json({ error: "Branch, section, and year are required." });
  }

  try {
    // Query to find teachers matching the branch, section, and year
    const teachers = await Teacher.find({ branch, section, year })
      .populate("subject_id", "name") // Optional: populate subject details if needed
      .exec();

      console.log(teachers);

    // Return the list of teachers
    return res.status(200).json(teachers);
  } catch (error) {
    console.error("Error fetching teachers:", error);
    return res.status(500).json({ error: "An error occurred while fetching teachers." });
  }
});


router.post('/bySubjectIds', async (req, res) => {
  try {
    const { subjectIds } = req.body;

    const teachers = await Teacher.find({
      subject_id: { $in: subjectIds },
    });

    if (!teachers.length) {
      return res.status(404).json({ message: 'No teachers found for the given subjects.' });
    }

    res.status(200).json(teachers);
  } catch (error) {
    console.error('Error fetching teachers:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/:id', async (req, res) => {
  const teacher = await Teacher.findById(req.params.id).populate('subject_id');
  res.json(teacher);
});

router.post('/', async (req, res) => {
  const teacher = new Teacher(req.body);
  await teacher.save();
  res.status(201).json(teacher);
});

router.put('/:id', async (req, res) => {
  const teacher = await Teacher.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(teacher);
});

router.delete('/:id', async (req, res) => {
  await Teacher.findByIdAndDelete(req.params.id);
  res.status(204).send();
});

module.exports = router;
