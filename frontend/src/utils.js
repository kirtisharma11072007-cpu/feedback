// src/utils.js
export const isFormValid = (subjects, selectedTeacher) => {
    return subjects.every((subject) => selectedTeacher[subject.subject_id]);
  };
  