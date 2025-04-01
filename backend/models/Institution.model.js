import mongoose from 'mongoose';
import { commonOptionsSchema } from './Metadata.model.js';

const institutionSchema = new mongoose.Schema({
  college_name: {
    type: String,
    required: true
  },
  logo_path: {
    type: String,
    default: '/assets/custom/logo.jpg'
  },
  college_abbr: {
    type: String,
    required: true
  },
  college_address: {
    type: String,
    required: true
  },
  college_code: {
    type: String,
    required: true
  },
  society_name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true
  },
  website: {
    type: String,
    required: true
  },
  phone_number: {
    type: String,
    required: true
  },
  help_desk: {
    type: String,
    required: true
  },
  marks_statement: {
    college_name: {
      type: String,
      required: true
    },
    society_name: {
      type: String,
      required: true
    },
    full_address: {
      type: String,
      required: true
    },
    short_address: {
      type: String,
      required: true
    }
  },
  hall_ticket: {
    college_name: {
      type: String,
      required: true
    },
    society_name: {
      type: String,
      required: true
    },
    full_address: {
      type: String,
      required: true
    },
    short_address: {
      type: String,
      required: true
    }
  },
  welcome_page: {
    college_name: {
      type: String,
      required: true
    },
    society_name: {
      type: String,
      required: true
    },
    full_address: {
      type: String,
      required: true
    },
    short_address: {
      type: String,
      required: true
    }
  }
}).add(commonOptionsSchema);

const Institution = mongoose.model('Institution', institutionSchema);

export default Institution;

