import React, { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Sidebar from "./SideBar";
import { CFormCheck } from "@coreui/react";
import StudentContext from "./StudentContext";

const FeedbackForm = () => {
  const { studentDetails } = useContext(StudentContext);
  const { branch, classYear, name, rollNo } = studentDetails; // Access context
  const [teachersBySubject, setTeachersBySubject] = useState({});
  const [feedback, setFeedback] = useState({});
  const [additionalFeedback, setAdditionalFeedback] = useState("");
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const questions = [
    "Comes to class at the right time",
    "Regularly engages the classes",
    "Takes attendance regularly",
    "Comes to class with full preparation & knowledge of the subject",
    "Better communication skills",
    "Helps in solving question papers, problems & difficulties",
    "Fairness in internal assessment",
    "Guides for careers and other courses",
    "Completes the syllabus in time",
    "Uses blackboard for teaching and stands to teach",
  ];

  useEffect(() => {
    const fetchTeachers = async () => {
      try {
        setLoading(true);
        const response = await axios.post(
          "http://localhost:5000/api/teachers/bySectionBranchYear",
          {
            branch: studentDetails.branch,
            section: studentDetails.section,
            year: studentDetails.classYear,
          }
        );

        const teachersMap = response.data.reduce((acc, teacher) => {
          const subjectId = teacher.subject_id?._id || teacher.subject_id; // Handle object or string
          if (!acc[subjectId]) acc[subjectId] = [];
          acc[subjectId].push(teacher);
          return acc;
        }, {});

        setTeachersBySubject(teachersMap);
      } catch (error) {
        console.error("Error fetching teachers:", error);
      } finally {
        setLoading(false);
      }
    };

    if (studentDetails) {
      fetchTeachers();
    }
  }, [studentDetails]);

  const handleRatingChange = (subjectId, questionIndex, rating) => {
    setFeedback((prevState) => ({
      ...prevState,
      [subjectId]: {
        ...prevState[subjectId],
        [questionIndex]: rating,
      },
    }));
  };

  const handleSubmit = async () => {
    try {
      const response = await axios.post("http://localhost:5000/api/students", studentDetails);
      const studentId = response.data._id;

      const feedbackData = {
        student_id: studentId,
        feedback: [
          ...studentDetails.subjects.main,
          ...studentDetails.subjects.elective,
        ].map((subject) => ({
          subject_id: subject.subject_id,
          teacher_id: teachersBySubject[subject.subject_id]?.[0]?._id || null,
          ratings: Object.keys(feedback[subject.subject_id] || {}).map(
            (questionIndex) => ({
              question: questions[questionIndex],
              rating: feedback[subject.subject_id][questionIndex],
            })
          ),
        })),
        additional_feedback: additionalFeedback || null,
        submitted_at: new Date(),
      };

      await axios.post("http://localhost:5000/api/feedbacks", feedbackData);
      navigate("/Thankyou");
    } catch (error) {
      console.error("Error submitting feedback:", error);
      alert("Error submitting feedback. Please try again.");
    }
  };

  const handlePrevious = () => {
    navigate("/subject-selection");
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1 bg-gray-100 p-6">
        <div className="mb-6">
          <div className="relative pt-1">
            <div className="flex mb-2 items-center justify-between">
              <span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-blue-600 bg-blue-200">
                Step 1: Personal Info
              </span>
              <span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-blue-600 bg-blue-200">
                Step 2: Subject Selection
              </span>
              <span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-blue-600 bg-blue-200">
                Step 3: Feedback & Submit
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-lg mb-8">
          <div className="flex justify-between text-lg text-gray-700">
            <div>
              <strong>Name:</strong> {name}
            </div>
            <div>
              <strong>Roll No:</strong> {rollNo}
            </div>
            <div>
              <strong>Branch:</strong> {branch}
            </div>
            <div>
              <strong>Class Year:</strong> {classYear}
            </div>
          </div>
        </div>

        <div className="mb-6">
          <h3 className="text-lg font-semibold text-gray-800">Subjects and Teachers</h3>
          <table className="table-auto w-full border-collapse border border-gray-300 mb-4">
            <thead>
              <tr>
                <th className="border border-gray-300 px-4 py-2">Subject</th>
                <th className="border border-gray-300 px-4 py-2">Teacher</th>
              </tr>
            </thead>
            <tbody>
              {[...studentDetails.subjects.main, ...studentDetails.subjects.elective].map(
                (subject) => (
                  <tr key={subject.subject_id}>
                    <td className="border border-gray-300 px-4 py-2">{subject.subject_name}</td>
                    <td className="border border-gray-300 px-4 py-2">
                      {teachersBySubject[subject.subject_id]?.map((teacher) => (
                        <div key={teacher._id}>Teacher Name: {teacher.name}</div>
                      )) || "No teacher assigned"}
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>

        <div className="overflow-x-auto">
          <table className="table-auto w-full border-collapse border border-gray-300">
            <thead>
              <tr>
                <th className="border border-gray-300 px-4 py-2">#</th>
                <th className="border border-gray-300 px-4 py-2">Question</th>
                {[...studentDetails.subjects.main, ...studentDetails.subjects.elective].map(
                  (subject) => (
                    <th key={subject.subject_id} className="border border-gray-300 px-4 py-2">
                      {subject.subject_name}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {questions.map((question, questionIndex) => (
                <tr key={questionIndex}>
                  <td className="border border-gray-300 px-4 py-2">{questionIndex + 1}</td>
                  <td className="border border-gray-300 px-4 py-2">{question}</td>
                  {[...studentDetails.subjects.main, ...studentDetails.subjects.elective].map(
                    (subject) => (
                      <td key={subject.subject_id} className="border border-gray-300 px-4 py-2">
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
                                feedback[subject.subject_id]?.[questionIndex] === rating
                              }
                              onChange={() =>
                                handleRatingChange(subject.subject_id, questionIndex, rating)
                              }
                            />
                          ))}
                        </div>
                      </td>
                    )
                  )}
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
            Additional Feedback (Optional):
          </label>
          <textarea
            id="additionalFeedback"
            value={additionalFeedback}
            onChange={(e) => setAdditionalFeedback(e.target.value)}
            className="w-full p-2 border border-gray-300 rounded-lg"
            rows="4"
            placeholder="Enter your feedback here..."
          />
        </div>

        <div className="mt-4 text-center">
          <button
            onClick={handlePrevious}
            className="bg-gray-600 text-white py-2 px-6 rounded-lg"
          >
            Previous
          </button>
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
