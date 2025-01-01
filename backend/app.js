const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const studentRoutes = require('./routes/studentRoutes');
const subjectRoutes = require('./routes/subjectRoutes');
const feedbackRoutes = require('./routes/feedbackRoutes');
const branchRoutes = require('./routes/branchRoutes');
const allocationRoutes = require('./routes/allocationRoutes');
const authRoutes = require("./routes/authRoutes");
const cors = require('cors');

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

app.use("/auth", authRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/feedbacks', feedbackRoutes);
app.use('/api/branches', branchRoutes);
app.use('/api/allocations', allocationRoutes);

mongoose.connect('mongodb://127.0.0.1:27017/collegeDB')
   .then(() => console.log('Connected to MongoDB'))
   .catch(err => console.error('MongoDB connection error:', err));

app.listen(PORT, () => {
   console.log(`Server is running on http://localhost:${PORT}`);
});
