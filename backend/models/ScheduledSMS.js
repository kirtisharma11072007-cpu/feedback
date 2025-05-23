import mongoose from 'mongoose';

const scheduledSMSSchema = new mongoose.Schema({
  mobileNumber: {
    type: String,
    required: true,
    validate: {
      validator: (v) => /^91\d{10}$/.test(v),
      message: 'Mobile number must start with 91 followed by 10 digits'
    }
  },
  content: {
    type: String,
    required: true
  },
  scheduledTime: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['PENDING', 'SENT', 'FAILED'],
    default: 'PENDING'
  },
  retryCount: {
    type: Number,
    default: 0
  },
  lastAttempt: Date,
  lastError: String,
  metadata: {
    type: {
      type: String,
      enum: ['OTP', 'ABSENCE_NOTIFICATION', 'GENERAL']
    },
    studentId: mongoose.Schema.Types.ObjectId,
    date: Date
  }
}, { timestamps: true });

scheduledSMSSchema.index({ status: 1, scheduledTime: 1 });
scheduledSMSSchema.index({ 'metadata.studentId': 1, 'metadata.date': 1 });

export default mongoose.model('ScheduledSMS', scheduledSMSSchema);
