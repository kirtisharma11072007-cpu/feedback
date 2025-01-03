// src/utils.js
import axios from 'axios';


export const isFormValid = (subjects, selectedTeacher) => {
  return subjects.every((subject) => selectedTeacher[subject.subject_id]);
};
axios.defaults.baseURL = 'http://localhost:5000/api';
export default axios;
