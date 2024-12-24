const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const studentRoutes = require('./routes/studentRoutes');
const subjectRoutes = require('./routes/subjectRoutes');
const teacherRoutes = require('./routes/teacherRoutes');
const feedbackRoutes = require('./routes/feedbackRoutes');
const branchRoutes = require('./routes/branchRoutes');
const Subject = require('./models/Subject');
const Teacher = require("./models/Teacher");
const cors = require('cors');

const app = express();
const PORT = 5000;

app.use(cors());
app.use(bodyParser.json());

app.use('/api/students', studentRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/teachers', teacherRoutes);
app.use('/api/feedbacks', feedbackRoutes);
app.use('/api/branches', branchRoutes);

mongoose.connect('mongodb://127.0.0.1:27017/collegeDB')
   .then(() => console.log('Connected to MongoDB'))
   .catch(err => console.error('MongoDB connection error:', err));

const { ObjectId } = mongoose.Types;

app.listen(PORT, () => {
   console.log(`Server is running on http://localhost:${PORT}`);
});
