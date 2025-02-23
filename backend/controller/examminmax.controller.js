import ExamMinMax from '../models/ExamMinMax.model.js';
import { extractRequestMetadata, createMetadataObject } from '../utils/metadata.utils.js';

export const getExamMinMax = async (req, res) => {
  try {
    const marks = await ExamMinMax.find({ is_deleted: false })
      .populate('examCategory')
      .populate('subject');
    res.status(200).json(marks);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching exam marks criteria', error: error.message });
  }
};

export const getExamMinMaxById = async (req, res) => {
  try {
    const { id } = req.params;
    const marks = await ExamMinMax.findOne({ _id: id, is_deleted: false })
      .populate('examCategory')
      .populate('subject');
    if (!marks) {
      return res.status(404).json({ message: 'Exam marks criteria not found' });
    }
    res.status(200).json(marks);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching exam marks criteria', error: error.message });
  }
};

export const createExamMinMax = async (req, res) => {
  try {
    const { records } = req.body;
    const { ip, browser_name, user_id } = extractRequestMetadata(req);

    const recordsWithMetadata = records.map(record => ({
      ...record,
      metadata: {
        created: createMetadataObject(user_id, ip, browser_name)
      }
    }));

    const result = await ExamMinMax.insertMany(recordsWithMetadata);
    res.status(201).json(result);
  } catch (error) {
    res.status(500).json({ message: 'Error creating exam marks criteria', error: error.message });
  }
};

export const updateExamMinMaxByExamCategory = async (req, res) => {
  try {
    const { examCategoryId } = req.params;
    const { records } = req.body;
    const { ip, browser_name, user_id } = extractRequestMetadata(req);

    const updatePromises = records.map(async (record) => {
      const existingRecord = await ExamMinMax.findOne({
        examCategory: examCategoryId,
        subject: record.subject,
        is_deleted: false
      });

      if (existingRecord) {
        const updates = {};
        const fields = ['minTheory', 'maxTheory', 'minPractical', 'maxPractical', 
                       'minAssignment', 'maxAssignment', 'minSubjectPass', 'maxSubject'];
                       
        fields.forEach(field => {
          if (existingRecord[field] !== record[field]) {
            updates[field] = record[field];
          }
        });

        if (Object.keys(updates).length > 0) {
          updates['metadata.last_updated'] = createMetadataObject(user_id, ip, browser_name);
          return ExamMinMax.findByIdAndUpdate(
            existingRecord._id,
            { $set: updates },
            { new: true }
          );
        }
        return existingRecord;
      } else {
        return ExamMinMax.create({
          ...record,
          metadata: {
            created: createMetadataObject(user_id, ip, browser_name)
          }
        });
      }
    });

    await Promise.all(updatePromises);
    
    const updatedRecords = await ExamMinMax.find({ 
      examCategory: examCategoryId,
      is_deleted: false 
    })
      .populate('examCategory')
      .populate('subject');

    res.status(200).json(updatedRecords);
  } catch (error) {
    res.status(500).json({ 
      message: 'Error updating exam marks criteria', 
      error: error.message 
    });
  }
};

export const getExamMinMaxByExamCategory = async (req, res) => {
  try {
    const { examCategoryId } = req.params;
    const marks = await ExamMinMax.find({
      examCategory: examCategoryId,
      is_deleted: false
    })
      .populate('examCategory')
      .populate('subject');
    res.status(200).json(marks);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching exam marks criteria', error: error.message });
  }
};

export const deleteExamMinMaxByExamCategory = async (req, res) => {
  try {
    const { examCategoryId } = req.params;
    const { ip, browser_name, user_id } = extractRequestMetadata(req);

    const result = await ExamMinMax.updateMany(
      { examCategory: examCategoryId, is_deleted: false },
      {
        $set: {
          is_deleted: true,
          is_disabled: true,
          'metadata.last_updated': createMetadataObject(user_id, ip, browser_name)
        }
      }
    );
    if (result.modifiedCount === 0) {
      return res.status(404).json({ message: 'No exam marks criteria found for this exam category' });
    }
    res.status(200).json({ message: 'Exam marks criteria deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting exam marks criteria', error: error.message });
  }
};

export const getMaxMarksByExamCategoryAndSubject = async (req, res) => {
  try {
    const { examCategoryId, subjectId } = req.params;
    console.log(`Received examCategoryId: ${examCategoryId}, subjectId: ${subjectId}`);
    const marks = await ExamMinMax.findOne({
      examCategory: examCategoryId,
      subject: subjectId,
      is_deleted: false
    }).populate('examCategory').populate('subject');

    if (!marks) {
      console.log('Max marks criteria not found');
      return res.status(404).json({ message: 'Max marks criteria not found' });
    }

    res.status(200).json(marks);
  } catch (error) {
    console.error('Error fetching max marks criteria:', error);
    res.status(500).json({ message: 'Error fetching max marks criteria', error: error.message });
  }
};

