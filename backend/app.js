import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';

import registerRoutes from './routes/register.routes.js';
import subjectRoutes from './routes/subject.routes.js';
import feedbackRoutes from './routes/feedback.routes.js';
import branchRoutes from './routes/branch.routes.js';
import batchRoutes from './routes/batch.routes.js';
import yearsRoutes from './routes/year.routes.js';
import divisionRoutes from './routes/division.routes.js';
import adminRoutes from './routes/admin.routes.js';
import allocationRoutes from './routes/allocation.routes.js';
import questionRoutes from './routes/question.routes.js';
import institution from './routes/institution.routes.js';
import studentRegistrationRoutes from './routes/studentRegistration.routes.js';
import designationRoutes from './routes/designation.routes.js';
import attendanceRoutes from './routes/attendance.routes.js';
import conductedClassRoutes from './routes/conductedClass.routes.js';
import absentRoutes from './routes/absent.routes.js';
import examCategoryRoutes from './routes/examCategory.routes.js';
import marksRoutes from './routes/examMarks.routes.js';
import connectDB from "./config/db.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
console.log('PORT:', process.env.PORT);
console.log('MONGO_URI:', process.env.MONGO_URI);


app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:3000'],
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-auth-token'],
  exposedHeaders: ['x-auth-token'],
  credentials: true
}));

app.use('/api/allocations', allocationRoutes);
app.use("/api/admin", adminRoutes);
app.use('/api/registers', registerRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/feedbacks', feedbackRoutes);
app.use('/api/branches', branchRoutes);
app.use('/api/batches', batchRoutes);
app.use("/api/years", yearsRoutes);
app.use('/api/divisions', divisionRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/institution', institution);
app.use('/api/student-registration', studentRegistrationRoutes);
app.use('/api/designations', designationRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/conducted-classes', conductedClassRoutes);
app.use('/api/absent', absentRoutes);
app.use('/api/examcategory', examCategoryRoutes);
app.use('/api/marks', marksRoutes);

connectDB();

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
