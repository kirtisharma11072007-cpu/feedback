import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import cors from 'cors';

// Import routes
import registerRoutes from './routes/register.routes.js';
import subjectRoutes from './routes/subject.routes.js';
import feedbackRoutes from './routes/feedback.routes.js';
import branchRoutes from './routes/branch.routes.js';
import authRoutes from './routes/auth.routes.js';
import batchRoutes from './routes/batch.routes.js';
import yearsRoutes from './routes/year.routes.js';
import divisionRoutes from './routes/division.routes.js';
import adminRoutes from './routes/admin.routes.js';
import allocationRoutes from './routes/allocation.routes.js';
import questionRoutes from './routes/question.routes.js';

dotenv.config();

const app = express();
const PORT = 5000;

// Use Express's built-in body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS configuration
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-auth-token'],
  credentials: true
}));

// Define routes
app.use('/api/allocations', allocationRoutes);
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

// Connect to MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/collegeDB', {
  serverSelectionTimeoutMS: 30000,
})
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// Start the server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
