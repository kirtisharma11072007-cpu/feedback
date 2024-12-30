import React, { createContext, useState } from "react";

const StudentContext = createContext();

export const StudentProvider = ({ children }) => {
  const [studentDetails, setStudentDetails] = useState({
    name: "",
    rollNo: "",
    universityRollNo: "",
    branch: "",
    batch: "",
    classYear: "",
    division: "",
    subjects: {
      main: [
        {
          subject_id: "",
          subject_name: "",
        },
      ],
      elective: [
        {
          subject_id: "",
          subject_name: "",
        },
      ],
    },
  });

  const resetStudentDetails = () => {
    setStudentDetails({
      name: "",
      rollNo: "",
      universityRollNo: "",
      branch: "",
      batch: "",
      classYear: "",
      division: "",
      subjects: {
        main: [
          {
            subject_id: "",
            subject_name: "",
          },
        ],
        elective: [
          {
            subject_id: "",
            subject_name: "",
          },
        ],
      },
    });
  };

  return (
    <StudentContext.Provider value={{ studentDetails, setStudentDetails, resetStudentDetails }}>
      {children}
    </StudentContext.Provider>
  );
};

export default StudentContext;
