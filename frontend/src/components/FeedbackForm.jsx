import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import Sidebar from "./SideBar";
import { CFormCheck } from "@coreui/react";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const FeedbackForm = () => {
  const [student, setStudent] = useState(null);
  const [teachersBySubject, setTeachersBySubject] = useState({});
  const [selectedTeacher, setSelectedTeacher] = useState({});
  const [feedback, setFeedback] = useState({});
  const [additionalFeedback, setAdditionalFeedback] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const location = useLocation();
  const navigate = useNavigate();

  const { studentId } = location.state || {};

  const questions = [
    "Comes to class at right time",
    "Regularly engages the classes",
    "Takes the attendance regularly",
    "Comes to class with full preparation & Knowledge of subject",
    "Better communication skills",
    "Helps in solving Question papers, problems & difficulties",
    "Fairness in Internal Assessment",
    "Guides for careers and other courses",
    "Completes the syllabus in time",
    "Whether uses blackboard for teaching and stands and teaches?",
  ];

  useEffect(() => {
    if (!studentId) {
      alert("Student ID is missing!");
      navigate("/");
      return;
    }

    const fetchStudentData = async () => {
      try {
        setLoading(true);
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
        setError("");
      } catch (error) {
        setError("Failed to fetch student data. Please try again later.");
        console.error(error);
      } finally {
        setLoading(false);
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

  const handleRatingChange = (subjectId, questionIndex, rating) => {
    setFeedback((prevState) => ({
      ...prevState,
      [subjectId]: {
        ...prevState[subjectId],
        [questionIndex]: rating,
      },
    }));
  };

  const handleAdditionalFeedbackChange = (e) => {
    setAdditionalFeedback(e.target.value);
  };

  const validateFeedback = () => {
    const allQuestionsAnswered = student.subjects.every((subject) =>
      questions.every(
        (_, index) => feedback[subject.subject_id]?.[index] !== undefined
      )
    );
    const isAdditionalFeedbackValid = additionalFeedback.trim().length > 0;
    return allQuestionsAnswered && isAdditionalFeedbackValid;
  };

  const handleSubmit = async () => {
    if (!validateFeedback()) {
      alert(
        "Please provide ratings for all questions, subjects, and additional feedback."
      );
      return;
    }

    try {
      const feedbackData = {
        student_id: studentId,
        feedback: student.subjects.map((subject) => ({
          subject_id: subject.subject_id,
          teacher_id: selectedTeacher[subject.subject_id] || null,
          ratings: Object.keys(feedback[subject.subject_id] || {}).map(
            (questionIndex) => ({
              question: questions[questionIndex],
              rating: feedback[subject.subject_id][questionIndex],
            })
          ),
        })),
        additional_feedback: additionalFeedback,
        submitted_at: new Date(),
      };

      await axios.post("http://localhost:5000/api/feedbacks", feedbackData);
      alert("Feedback submitted successfully!");
      navigate("/Thankyou");
    } catch (error) {
      alert("Error submitting feedback. Please try again later.");
      console.error(error);
    }
  };

  if (loading) return <div>Loading...</div>;

  if (error) return <div className="text-red-600">{error}</div>;

  return (
    <div className="flex h-screen">
      <Sidebar />

      <main className="flex-1 bg-gray-100 p-6">
        <div className="mb-6">
          <div className="relative pt-1">
            <div className="flex mb-2 items-center justify-between">
              {[
                "Step 1: Personal Info",
                "Step 2: Subject Selection",
                "Step 3: Feedback & Submit",
              ].map((step, index) => (
                <span
                  key={index}
                  className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-blue-600 bg-blue-200"
                >
                  {step}
                </span>
              ))}
            </div>

            <div className="flex mb-2">
              <div className="w-full h-2 bg-gray-300 rounded-full">
                <div
                  className="h-full bg-blue-600 rounded-full transition-all ease-in-out"
                  style={{ width: "100%" }}
                ></div>
              </div>
            </div>

            <div className="flex justify-between text-xs text-gray-600">
              <div>Step 1</div>
              <div>Step 2</div>
              <div>Step 3</div>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-lg mb-8">
          <div className="flex justify-between text-lg text-gray-700">
            <div>
              <strong>Name:</strong> {student.name}
            </div>
            <div>
              <strong>Roll No:</strong> {student.rollNo}
            </div>
            <div>
              <strong>Branch:</strong> {student.branch}
            </div>
            <div>
              <strong>Class Year:</strong> {student.class}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto mt-6">
          <table className="table-auto w-full border-collapse border border-gray-300">
            <thead>
              <tr>
                <th className="border border-gray-300 px-4 py-2">Question</th>
                {student.subjects.map((subject) => (
                  <th
                    key={subject.subject_id}
                    className="border border-gray-300 px-4 py-2"
                  >
                    {subject.subject_name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {questions.map((question, questionIndex) => (
                <tr key={questionIndex}>
                  <td className="border border-gray-300 px-4 py-2">
                    {question}
                  </td>
                  {student.subjects.map((subject) => (
                    <td
                      key={subject.subjeect_id}
                      className="border border-gray-300 px-4 py-2"
                    >
                      <div className="flex justify-center space-x-2">
                        {[1, 2, 3, 4, 5].map((rating) => (
                          <CFormCheck
                            type="radio"
                            key={rating}
                            id={`rating-${subject.subject_id}-${questionIndex}-${rating}`}
                            name={`rating-${subject.subject_id}-${questionIndex}`}
                            value={rating}
                            label={rating.toString()}
                            checked={
                              feedback[subject.subject_id]?.[questionIndex] ===
                              rating
                            }
                            onChange={() =>
                              handleRatingChange(
                                subject.subject_id,
                                questionIndex,
                                rating
                              )
                            }
                          />
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6">
          <label
            htmlFor="additionalFeedback"
            className="block text-gray-700 text-sm font-semibold mb-2"
          >
            Any additional feedback? Please use this space:
          </label>
          <textarea
            id="additionalFeedback"
            value={additionalFeedback}
            onChange={handleAdditionalFeedbackChange}
            className="w-full p-2 border border-gray-300 rounded-lg"
            rows="4"
            placeholder="Enter your feedback here..."
          />
        </div>

        <div className="mt-4 flex justify-end">
          <button
            onClick={handleSubmit}
            className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700"
          >
            Submit Feedback
          </button>
        </div>
      </main>
    </div>
  );
};

export default FeedbackForm;

// // Collapsible Student Info component
// const CollapsibleStudentInfo = ({ student }) => {
//   const [isOpen, setIsOpen] = useState(false);

//   return (
//     <div className="bg-white p-4 rounded-lg shadow-lg mb-8">
//       <div
//         className="flex justify-between items-center cursor-pointer"
//         onClick={() => setIsOpen(!isOpen)}
//       >
//         <h2 className="text-xl font-semibold text-blue-700">
//           Student Information
//         </h2>
//         <span className="text-blue-600">{isOpen ? "Hide" : "Show"}</span>
//       </div>
//       {isOpen && (
//         <div className="mt-4 space-y-2">
//           <div className="flex justify-between text-lg text-gray-700">
//             <strong>Name:</strong>
//             <span>{student.name}</span>
//           </div>
//           <div className="flex justify-between text-lg text-gray-700">
//             <strong>Roll No:</strong>
//             <span>{student.rollNo}</span>
//           </div>
//           <div className="flex justify-between text-lg text-gray-700">
//             <strong>Branch:</strong>
//             <span>{student.branch}</span>
//           </div>
//           <div className="flex justify-between text-lg text-gray-700">
//             <strong>Class Year:</strong>
//             <span>{student.class}</span>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// };
