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
      enum: ['OTP', 'ABSENCE_NOTIFICATION', 'GENERAL', 'FEE_RECEIPT'],
      required: true
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Registers',
      required: function() {
        return ['ABSENCE_NOTIFICATION', 'FEE_RECEIPT'].includes(this.metadata.type);
      }
    },
    date: {
      type: Date,
      required: function() {
        return this.metadata.type === 'ABSENCE_NOTIFICATION';
      }
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: function() {
        return this.metadata.type === 'ABSENCE_NOTIFICATION';
      }
    }
  }
}, { timestamps: true });

scheduledSMSSchema.index({ status: 1, scheduledTime: 1 });
scheduledSMSSchema.index({ 'metadata.studentId': 1, 'metadata.date': 1 });

export default mongoose.model('ScheduledSMS', scheduledSMSSchema);
