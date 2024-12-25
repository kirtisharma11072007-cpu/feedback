import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import Sidebar from "./SideBar";
import { isFormValid } from "../utils";

const FeedbackForm = () => {
  const [student, setStudent] = useState(null);
  const [teachersBySubject, setTeachersBySubject] = useState({});
  const [selectedTeacher, setSelectedTeacher] = useState({});
  const [feedback, setFeedback] = useState({});
  const location = useLocation();
  const navigate = useNavigate();

  const { studentId } = location.state || {};

  useEffect(() => {
    if (!studentId) {
      alert("Student ID is missing!");
      navigate("/");
      return;
    }

    const fetchStudentData = async () => {
      try {
        const response = await axios.get(
          `http://localhost:5000/api/students/${studentId}`
        );
        setStudent(response.data);

        const subjectIds = response.data.subjects.map(
          (subject) => subject.subject_id
        );

        if (subjectIds.length > 0) {
          const teachersResponse = await axios.post(
            "http://localhost:5000/api/teachers/bySubjectIds",
            { subjectIds }
          );

          const teachersBySubjectMap = teachersResponse.data.reduce(
            (acc, teacher) => {
              const { subject_id } = teacher;
              if (!acc[subject_id]) acc[subject_id] = [];
              acc[subject_id].push(teacher);
              return acc;
            },
            {}
          );

          setTeachersBySubject(teachersBySubjectMap);
        }
      } catch (error) {
        alert("Failed to fetch student data. Try again later.");
        console.error(error);
      }
    };

    fetchStudentData();
  }, [studentId, navigate]);

  const handleTeacherChange = (subjectId, teacherId) => {
    setSelectedTeacher((prevState) => ({
      ...prevState,
      [subjectId]: teacherId,
    }));
  };

  const handleRatingChange = (subjectId, question, rating) => {
    setFeedback((prevState) => {
      const updatedFeedback = { ...prevState };
      if (!updatedFeedback[subjectId]) updatedFeedback[subjectId] = {};
      updatedFeedback[subjectId][question] = rating;
      return updatedFeedback;
    });
  };

  const handleSubmit = async () => {
    const unselectedSubjects = student.subjects.filter(
      (subject) => !selectedTeacher[subject.subject_id]
    );

    if (unselectedSubjects.length > 0) {
      alert("Please select a teacher for each subject.");
      return;
    }

    try {
      const feedbackData = {
        student_id: studentId,
        feedback: student.subjects.map((subject) => ({
          subject_id: subject.subject_id,
          teacher_id: selectedTeacher[subject.subject_id] || null,
          ratings: Array.from({ length: 10 }).map((_, index) => ({
            question: `Question ${index + 1}`,
            rating: feedback[subject.subject_id]
              ? feedback[subject.subject_id][`question${index + 1}`]
              : 1,
          })),
        })),
        submitted_at: new Date(),
      };

      await axios.post("http://localhost:5000/api/feedbacks", feedbackData);
      alert("Feedback submitted successfully!");
      navigate("/");
    } catch (error) {
      alert("Error submitting feedback. Try again later.");
      console.error(error);
    }
  };

  if (!student) return <div>Loading...</div>;

  const completedSubjects = student.subjects.filter(
    (subject) => selectedTeacher[subject.subject_id]
  ).length;

  const progressPercentage = Math.round(
    (completedSubjects / student.subjects.length) * 100
  );

  return (
    <div className="flex h-screen">
      <Sidebar />

      <main className="flex-1 bg-gray-100">
        <div className="bg-blue-600 text-white p-4">
          <h2>Step 3: Provide Feedback</h2>
          <div className="w-full bg-gray-300 h-2 rounded">
            <div
              className="bg-blue-500 h-2 rounded"
              style={{ width: `${progressPercentage}%` }}
            ></div>
          </div>
          <p className="text-center text-sm">{progressPercentage}% Complete</p>
        </div>

        <div className="overflow-x-auto p-4">
          <table className="w-full border-collapse border border-gray-400">
            <thead>
              <tr>
                <th className="border p-2">Subject</th>
                {student.subjects.map((subject) => (
                  <th key={subject.subject_id} className="border p-2">
                    {subject.subject_name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border p-2">Select Teacher</td>
                {student.subjects.map((subject) => (
                  <td key={subject.subject_id} className="border p-2">
                    <select
                      onChange={(e) =>
                        handleTeacherChange(subject.subject_id, e.target.value)
                      }
                      value={selectedTeacher[subject.subject_id] || ""}
                      className="p-2 border"
                    >
                      <option value="">Select Teacher</option>
                      {teachersBySubject[subject.subject_id] &&
                        teachersBySubject[subject.subject_id].map((teacher) => (
                          <option key={teacher._id} value={teacher._id}>
                            {teacher.name}
                          </option>
                        ))}
                    </select>
                  </td>
                ))}
              </tr>
              {Array.from({ length: 10 }).map((_, index) => (
                <tr key={index}>
                  <td className="border p-2">Question {index + 1}</td>
                  {student.subjects.map((subject) => (
                    <td key={subject.subject_id} className="border p-2">
                      <select
                        onChange={(e) =>
                          handleRatingChange(
                            subject.subject_id,
                            `question${index + 1}`,
                            e.target.value
                          )
                        }
                        value={
                          feedback[subject.subject_id]
                            ? feedback[subject.subject_id][
                                `question${index + 1}`
                              ]
                            : 1
                        }
                        className="p-2 border"
                      >
                        <option value="1">1</option>
                        <option value="2">2</option>
                        <option value="3">3</option>
                        <option value="4">4</option>
                        <option value="5">5</option>
                      </select>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-4">
          <button
            disabled={!isFormValid}
            onClick={handleSubmit}
            className={`px-4 py-2 ${
              isFormValid ? "bg-blue-500" : "bg-gray-300 cursor-not-allowed"
            }`}
          >
            Submit Feedback
          </button>
        </div>
      </main>
    </div>
  );
};

export default FeedbackForm;
