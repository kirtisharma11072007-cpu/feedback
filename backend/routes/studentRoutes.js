// routes/studentRoutes.js
const express = require("express");
const router = express.Router();
const Student = require("../models/Students");

router.get("/", async (req, res) => {
  const students = await Student.find().populate("subjects.subject_id");
  res.json(students);
});

router.get("/:id", async (req, res) => {
  const student = await Student.findById(req.params.id).populate(
    "subjects.subject_id"
  );
  res.json(student);
});

router.post("/", async (req, res) => {
  const student = new Student(req.body);
  console.log(req.body, 20);
  await student.save();
  res.status(201).json(student);
});

router.put("/:id", async (req, res) => {
  console.log(req.params.id);
  const student = await Student.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
  });
  console.log(student, 28);
  res.json(student);
});

router.delete("/:id", async (req, res) => {
  await Student.findByIdAndDelete(req.params.id);
  res.status(204).send();
});

module.exports = router;
