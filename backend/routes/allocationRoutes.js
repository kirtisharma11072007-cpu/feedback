// allocationRoutes.js
const express = require('express');
const Allocation = require('../models/Allocation');
const router = express.Router();

// Create a new allocation
router.post('/', async (req, res) => {
    try {
        const allocation = new Allocation(req.body);
        await allocation.save();
        res.status(201).json(allocation);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Get all allocations
router.get('/', async (req, res) => {
    try {
        const allocations = await Allocation.find()
            .populate('teacherId subjectId branchId');
        res.json(allocations);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

module.exports = router;
