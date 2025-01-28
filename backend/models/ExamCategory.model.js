import mongoose from 'mongoose';
import { commonOptionsSchema } from './Metadata.model.js';

const examCategorySchema = new mongoose.Schema({
  category: {
    type: String,
    required: true,
    trim: true
  },
  code: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    required: true,
    enum: ['Internal', 'External'],
  },
  ...commonOptionsSchema.obj
});

examCategorySchema.index({ category: 1 });
examCategorySchema.index({ code: 1 });
examCategorySchema.index({ is_deleted: 1, is_disabled: 1 });

const ExamCategory = mongoose.model('ExamCategory', examCategorySchema);

export default ExamCategory;