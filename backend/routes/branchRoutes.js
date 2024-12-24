// routes/branchRoutes.js
const express = require('express');
const router = express.Router();
const Branch = require('../models/Branch');

router.get('/', async (req, res) => {
  const branches = await Branch.find();
  res.json(branches);
});

router.get('/:id', async (req, res) => {
  const branch = await Branch.findById(req.params.id);
  res.json(branch);
});

router.post('/', async (req, res) => {
  const branch = new Branch(req.body);
  await branch.save();
  res.status(201).json(branch);
});

router.put('/:id', async (req, res) => {
  const branch = await Branch.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(branch);
});

router.delete('/:id', async (req, res) => {
  await Branch.findByIdAndDelete(req.params.id);
  res.status(204).send();
});

module.exports = router;
