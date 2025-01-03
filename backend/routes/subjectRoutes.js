const express = require('express');
const router = express.Router();
const Subject = require('../models/Subject');

router.post('/', async (req, res) => {
  try {
    const newSubject = new Subject(req.body);
    await newSubject.save();
    res.status(201).json(newSubject);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// In backend/routes/subjectRoutes.js
router.get("/", async (req, res) => {
  try {
    const { branchId, year } = req.query;
    const subjects = await Subject.find({ branch: branchId, year });
    if (!subjects) {
      return res.status(404).json({ message: "No subjects found." });
    }
    res.json(subjects);
  } catch (error) {
    res.status(500).json({ message: "Error fetching subjects." });
  }
});


router.get('/:id', async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.id);
    if (!subject) return res.status(404).json({ message: 'Subject not found' });
    res.status(200).json(subject);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const updatedSubject = await Subject.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.status(200).json(updatedSubject);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await Subject.findByIdAndDelete(req.params.id);
    res.status(204).json({ message: 'Subject deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
