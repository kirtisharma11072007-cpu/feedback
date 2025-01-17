import mongoose from 'mongoose';

const actionMetadataSchema = new mongoose.Schema({
  user_id: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Admin',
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
    type: Date,
    default: Date.now 
  }
}, { _id: false }); // Disable _id generation for subdocuments

actionMetadataSchema.index({ user_id: 1, datetime: -1 });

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
  deletion_date: {
    type: Date
  },
  // deletion_reason: {
  //   type: String
  // }
});

commonOptionsSchema.index({ is_deleted: 1, is_disabled: 1 });

const metadataSchema = new mongoose.Schema({
  created: actionMetadataSchema,
  last_updated: actionMetadataSchema
});

actionMetadataSchema.methods.validateMetadata = function() {
  if (!this.user_id || !this.ip || !this.browser_name) {
    throw new Error('Invalid metadata: missing required fields');
  }
};

export { metadataSchema, actionMetadataSchema, commonOptionsSchema };
