const express = require('express');
const router = express.Router();
const Batch = require('../models/Batch');

// Create new batch
router.post('/', async (req, res) => {
    try {
        const newBatch = new Batch(req.body);
        await newBatch.save();
        res.status(201).json(newBatch);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get all batches
router.get('/', async (req, res) => {
    try {
        const { branchId } = req.query;
        let query = {};
        
        if (branchId) {
            query.branchId = branchId;
        }
        
        const batches = await Batch.find(query);
        res.status(200).json(batches);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get batch by ID
router.get('/:id', async (req, res) => {
    try {
        const batch = await Batch.findById(req.params.id);
        if (!batch) return res.status(404).json({ message: 'Batch not found' });
        res.status(200).json(batch);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update batch
router.put('/:id', async (req, res) => {
    try {
        const updatedBatch = await Batch.findByIdAndUpdate(
            req.params.id, 
            req.body, 
            { new: true }
        );
        if (!updatedBatch) {
            return res.status(404).json({ message: 'Batch not found' });
        }
        res.status(200).json(updatedBatch);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete batch
router.delete('/:id', async (req, res) => {
    try {
        const deletedBatch = await Batch.findByIdAndDelete(req.params.id);
        if (!deletedBatch) {
            return res.status(404).json({ message: 'Batch not found' });
        }
        res.status(204).send();
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
