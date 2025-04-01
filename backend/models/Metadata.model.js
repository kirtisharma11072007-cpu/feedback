import mongoose from 'mongoose';

const actionMetadataSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  ip: {
    type: String,
    required: true
  },
  browser_name: {
    type: String,
    required: true
  },
  datetime: {
    type: String, // Changed to String to store formatted date
    required: true
  }
}, { _id: false });

const commonOptionsSchema = new mongoose.Schema({
  is_disabled: {
    type: Boolean,
    default: false
  },
  is_deleted: {
    type: Boolean,
    default: false
  },
  metadata: {
    created: actionMetadataSchema,
    last_updated: actionMetadataSchema
  },
});


const metadataSchema = new mongoose.Schema({
  created: actionMetadataSchema,
  last_updated: actionMetadataSchema
});

actionMetadataSchema.methods.validateMetadata = function () {
  if (!this.ip || !this.browser_name) {
    throw new Error('Invalid metadata: missing required fields');
  }
};

export { metadataSchema, actionMetadataSchema, commonOptionsSchema };
