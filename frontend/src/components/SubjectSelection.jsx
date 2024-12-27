import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import Sidebar from "./SideBar";
import { CFormCheck } from "@coreui/react";

const SubjectSelection = () => {
  const [subjects, setSubjects] = useState([]);
  const [selectedSubjects, setSelectedSubjects] = useState({
    main: [],
    elective: [],
  });
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const location = useLocation();
  const navigate = useNavigate();

  const { studentId, branch, classYear, name, rollNo } = location.state || {};
  console.log(studentId, branch, classYear, name, rollNo,"studentId, branch, classYear, name, rollNo");
  useEffect(() => {
    if (!branch || !classYear) {
      console.error("Branch or Class Year is missing!");
      navigate("/");
      return;
    }

    const fetchSubjects = async () => {
      setLoading(true);
      try {
        const response = await axios.get("http://localhost:5000/api/subjects", {
          params: { branch, year: classYear },
        });
        setSubjects(response.data);
      } catch (error) {
        console.error("Error fetching subjects", error);
        setErrorMessage("Error fetching subjects. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchSubjects();
  }, [branch, classYear, navigate]);

  const handleSubjectChange = (type, subjectId) => {
    setSelectedSubjects((prevState) => {
      const updatedSubjects = { ...prevState };
      const subject = subjects.find((sub) => sub._id === subjectId);
      if (!subject) return prevState;

      const subjectDetails = {
        subject_id: subject._id,
        subject_name: subject.name,
        type: subject.type,
      };

      if (updatedSubjects[type].some((item) => item.subject_id === subjectId)) {
        updatedSubjects[type] = updatedSubjects[type].filter(
          (item) => item.subject_id !== subjectId
        );
      } else {
        updatedSubjects[type].push(subjectDetails);
      }

      return updatedSubjects;
    });
  };

  const handleSubmit = async () => {
    if (
      selectedSubjects.main.length === 0 &&
      selectedSubjects.elective.length === 0
    ) {
      setErrorMessage("Please select at least one subject.");
      return;
    }

    try {
      const formattedSubjects = [
        ...selectedSubjects.main,
        ...selectedSubjects.elective,
      ];

      const response = await axios.put(
        `http://localhost:5000/api/students/${studentId}`,
        { subjects: formattedSubjects }
      );

      // Navigate to the feedback page, passing selected subjects and student data
      navigate("/feedback", { state: { studentId, selectedSubjects } });
    } catch (error) {
      setErrorMessage("Error saving subjects. Please try again later.");
    }
  };

  const handlePrevious = () => {
    navigate("/", { state: { studentId, name, rollNo, branch, classYear } });
  };

  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1 bg-gray-50 p-6">
        {/* Steps Indicator */}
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
                  style={{ width: "66%" }}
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

        {/* Student Information (Compact Inline Layout) */}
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

        {/* Subject Selection */}
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-gray-800">Main Subjects</h3>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {subjects
              .filter((subject) => subject.type === "main")
              .map((subject) => (
                <div
                  key={subject._id}
                  className="flex items-center space-x-3 p-4 border rounded-lg shadow-sm hover:bg-blue-50"
                >
                  <CFormCheck
                    id={`main-subject-${subject._id}`} // Unique id for accessibility
                    label={subject.name}
                    checked={selectedSubjects.main.some(
                      (item) => item.subject_id === subject._id
                    )}
                    onChange={() => handleSubjectChange("main", subject._id)}
                    className="form-checkbox h-5 w-5 text-blue-600"
                  />
                </div>
              ))}
          </div>
        </div>

        {/* Elective Subjects */}
        <div>
          <h3 className="text-xl font-semibold text-gray-800">
            Elective Subjects
          </h3>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {subjects
              .filter((subject) => subject.type === "elective")
              .map((subject) => (
                <div
                  key={subject._id}
                  className="flex items-center space-x-3 p-4 border rounded-lg shadow-sm hover:bg-blue-50"
                >
                  <CFormCheck
                    id={`elective-subject-${subject._id}`} // Unique id for accessibility
                    label={subject.name}
                    checked={selectedSubjects.elective.some(
                      (item) => item.subject_id === subject._id
                    )}
                    onChange={() =>
                      handleSubjectChange("elective", subject._id)
                    }
                    className="form-checkbox h-5 w-5 text-blue-600"
                  />
                </div>
              ))}
          </div>
        </div>

        {/* Submit Button */}
        <div className="mt-8 text-center">
          <button
            onClick={handleSubmit}
            disabled={
              loading ||
              (selectedSubjects.main.length === 0 &&
                selectedSubjects.elective.length === 0)
            }
            className="bg-blue-600 text-white py-2 px-6 rounded-lg disabled:bg-gray-400"
          >
            {loading ? "Submitting..." : "Next"}
          </button>
          {errorMessage && (
            <div className="mt-4 text-red-600">{errorMessage}</div>
          )}
        </div>

        {/* Previous Button */}
        <div className="mt-4 text-center">
          <button
            onClick={handlePrevious}
            className="bg-gray-600 text-white py-2 px-6 rounded-lg"
          >
            Previous
          </button>
        </div>
      </main>
    </div>
  );
};

export default SubjectSelection;

// <div className="bg-white p-6 rounded-lg shadow-lg mb-8">
//   <div className="text-center">
//     <h2 className="text-xl font-semibold text-blue-700">Student Information</h2>
//     <div className="mt-4">
//       <p className="text-lg text-gray-700">
//         <strong>Name:</strong> {name}
//       </p>
//       <p className="text-lg text-gray-700">
//         <strong>Roll No:</strong> {rollNo}
//       </p>
//       <p className="text-lg text-gray-700">
//         <strong>Branch:</strong> {branch}
//       </p>
//       <p className="text-lg text-gray-700">
//         <strong>Class Year:</strong> {classYear}
//       </p>
//     </div>
//   </div>
// </div>;
