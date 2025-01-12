const express = require('express');
const mongoose = require('mongoose');
const registerRoutes = require('./routes/registerRoutes');
const subjectRoutes = require('./routes/subjectRoutes');
const feedbackRoutes = require('./routes/feedbackRoutes');
const branchRoutes = require('./routes/branchRoutes');
const authRoutes = require("./routes/authRoutes");
const batchRoutes = require("./routes/batchRoutes");
const yearsRoutes = require('./routes/yearRoutes');
const divisionRoutes = require('./routes/divisionRoutes');
const adminRoutes = require("./routes/adminRoutes");

const app = express();
const bodyParser = require('body-parser');
const cors = require('cors');

// Update CORS configuration to allow multiple origins
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-auth-token'],
  credentials: true
}));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

const PORT = 5000;

const allocationRoutes = require('./routes/allocationRoutes');
app.use('/api/allocations', allocationRoutes);

const questionRoutes = require('./routes/questionRoutes');

app.use(express.json());

app.use("/auth", authRoutes);
app.use("/admin", adminRoutes);

app.use('/api/registers', registerRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/feedbacks', feedbackRoutes);
app.use('/api/branches', branchRoutes);
app.use('/api/batches', batchRoutes);
app.use("/api/years", yearsRoutes);
app.use('/api/divisions', divisionRoutes);
app.use('/api/questions', questionRoutes);

mongoose.connect('mongodb://127.0.0.1:27017/collegeDB', {
  serverSelectionTimeoutMS: 30000,
})
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
