const express = require('express');
const router = express.Router();
const Allocation = require('../models/Allocation');

router.post('/', async (req, res) => {
  try {
    const { teacher_id, subject_id, subject_name, register_id, batch_id, branch_id, division_id, year_id } = req.body;

    if (!teacher_id || !subject_id || !subject_name || !register_id || !batch_id || !branch_id || !division_id || !year_id) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const allocation = new Allocation(req.body);
    await allocation.save();
    res.status(201).json(allocation);
  } catch (err) {
    res.status(500).json({ error: 'Error saving allocation: ' + err.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const allocations = await Allocation.find()
      .populate('teacher_id subject_id register_id batch_id branch_id division_id year_id');
    res.status(200).json(allocations);
  } catch (err) {
    res.status(500).json({ error: 'Error fetching allocations: ' + err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const allocation = await Allocation.findById(req.params.id)
      .populate('teacher_id subject_id register_id batch_id branch_id division_id year_id');

    if (!allocation) return res.status(404).json({ message: 'Allocation not found' });

    res.status(200).json(allocation);
  } catch (err) {
    res.status(500).json({ error: 'Error fetching allocation: ' + err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { teacher_id, subject_id, subject_name, register_id, batch_id, branch_id, division_id, year_id } = req.body;

    if (!teacher_id || !subject_id || !subject_name || !register_id || !batch_id || !branch_id || !division_id || !year_id) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const updatedAllocation = await Allocation.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updatedAllocation) return res.status(404).json({ message: 'Allocation not found' });

    res.status(200).json(updatedAllocation);
  } catch (err) {
    res.status(500).json({ error: 'Error updating allocation: ' + err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const allocation = await Allocation.findByIdAndDelete(req.params.id);
    if (!allocation) return res.status(404).json({ message: 'Allocation not found' });

    res.status(204).json({ message: 'Allocation deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Error deleting allocation: ' + err.message });
  }
});

router.post('/api/allocations', async (req, res) => {
  const { branch, subject, teacher, batch, division, year } = req.body;

  if (!branch || !subject || !teacher || !batch || !division || !year) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  try {
    const newAllocation = new Allocation({
      branch,
      subject,
      teacher,
      batch,
      division,
      year,
    });

    await newAllocation.save();
    res.status(201).json({ message: 'Allocation created successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});


module.exports = router;
