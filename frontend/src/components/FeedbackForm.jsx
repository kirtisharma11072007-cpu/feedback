import { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Sidebar from "./SideBar";
import { CFormCheck } from "@coreui/react";
import StudentContext from "./StudentContext";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const FeedbackForm = () => {
  const { studentDetails } = useContext(StudentContext);
  const { branch, classYear, name, rollNo, division, universityRollNo, batch } =
    studentDetails;
  const [teachersBySubject, setTeachersBySubject] = useState({});
  const [feedback, setFeedback] = useState({});
  const [additionalFeedback, setAdditionalFeedback] = useState("");
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchQuestions = async () => {
      try {
        const response = await axios.get("http://localhost:5000/api/questions");
        setQuestions(response.data);
      } catch (error) {
        console.error("Error fetching questions:", error);
      }
    };

    fetchQuestions();
  }, []);

  useEffect(() => {
    const fetchTeachers = async () => {
      try {
        setLoading(true);
        const response = await axios.get(
          "http://localhost:5000/api/registers/teachers"
        );

        const teachersMap = response.data.reduce((acc, teacher) => {
          const subjectId = teacher.subject_id?._id || teacher.subject_id;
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      toast.error("Please fill in all required feedback");
      return;
    }

    setIsSubmitting(true);
    try {
      const feedbackData = {
        student_id: studentDetails.rollNo,
        feedback: [
          ...studentDetails.subjects.main,
          ...studentDetails.subjects.elective,
        ].map((subject) => {
          const teacherForSubject = teachersBySubject[subject.subject_id]?.[0];
          if (!teacherForSubject) {
            console.warn(`No teacher found for subject ${subject.subject_id}`);
            return null;
          }
          return {
            student_id: studentDetails.rollNo,
            subject_id: subject.subject_id,
            teacher_id: teacherForSubject._id,
            ratings: questions.map((question, index) => ({
              question: question.question_text,
              rating: parseInt(feedback[subject.subject_id]?.[index]) || 1,
            })),
          };
        }).filter(Boolean), // Remove null entries where no teacher was found
        additional_feedback: additionalFeedback,
      };

      console.log('Submitting feedback data:', feedbackData);

      const response = await axios.post(
        "http://localhost:5000/api/feedbacks",
        feedbackData,
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        }
      );

      if (response.status === 201) {
        toast.success("Feedback submitted successfully!");
        navigate("/Thankyou");
      }
    } catch (error) {
      console.error("Error submitting feedback:", error);
      toast.error(error.response?.data?.message || "Failed to submit feedback. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrevious = () => {
    navigate("/subject-selection");
  };

  const validateForm = () => {
    const allSubjects = [
      ...studentDetails.subjects.main,
      ...studentDetails.subjects.elective,
    ];

    const hasAllRatings = allSubjects.every((subject) =>
      questions.every((_, index) => feedback[subject.subject_id]?.[index])
    );

    if (!hasAllRatings) {
      toast.error("Please provide ratings for all questions");
      return false;
    }

    return true;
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
            <div>
              <strong>Univ Roll No:</strong> {universityRollNo}
            </div>
            <div>
              <strong>Division:</strong> {division}
            </div>
            <div>
              <strong>Batch:</strong> {batch}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="table-auto w-full border-collapse border border-gray-300 text-sm">
            <thead>
              <tr className="bg-gray-200 text-gray-700">
                <th className="border border-gray-300 px-2 py-2">#</th>
                <th className="border border-gray-300 px-2 py-2">Question</th>
                {[
                  ...studentDetails.subjects.main,
                  ...studentDetails.subjects.elective,
                ].map((subject) => (
                  <th
                    key={subject.subject_id}
                    className="border border-gray-300 px-2 py-2 text-center"
                  >
                    <div className="text-sm font-semibold">
                      {subject.subject_name}
                    </div>
                    <div className="text-xs text-gray-600">
                      {teachersBySubject[subject.subject_id] &&
                      teachersBySubject[subject.subject_id].length > 0
                        ? teachersBySubject[subject.subject_id][0].name
                        : "No teacher assigned"}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {questions.map((question, questionIndex) => (
                <tr key={questionIndex} className="hover:bg-gray-100">
                  <td className="border border-gray-300 px-2 py-1 text-center">
                    {questionIndex + 1}
                  </td>
                  <td className="border border-gray-300 px-2 py-1 text-gray-700">
                    {question.question_text}
                  </td>
                  {[
                    ...studentDetails.subjects.main,
                    ...studentDetails.subjects.elective,
                  ].map((subject) => (
                    <td
                      key={subject.subject_id}
                      className="border border-gray-300 px-2 py-1 text-center"
                    >
                      <div className="flex justify-center space-x-2">
                        {[1, 2, 3, 4, 5].map((rating) => (
                          <div
                            key={rating}
                            className="flex flex-col items-center text-xs space-y-1"
                          >
                            <CFormCheck
                              type="radio"
                              id={`rating-${subject.subject_id}-${questionIndex}-${rating}`}
                              name={`rating-${subject.subject_id}-${questionIndex}`}
                              value={rating}
                              className="h-3 w-3 accent-blue-500"
                              checked={
                                feedback[subject.subject_id]?.[
                                  questionIndex
                                ] === rating
                              }
                              onChange={() =>
                                handleRatingChange(
                                  subject.subject_id,
                                  questionIndex,
                                  rating
                                )
                              }
                            />
                            <label
                              htmlFor={`rating-${subject.subject_id}-${questionIndex}-${rating}`}
                              className="text-gray-600"
                            >
                              {rating}
                            </label>
                          </div>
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

        <div className="mt-4 flex justify-between items-center">
          <button
            onClick={handlePrevious}
            className="bg-gray-600 text-white py-2 px-6 rounded-lg"
          >
            Previous
          </button>
          <div className="mt-4 flex justify-end">
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700"
            >
              {isSubmitting ? "Submitting..." : "Submit Feedback"}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default FeedbackForm;
