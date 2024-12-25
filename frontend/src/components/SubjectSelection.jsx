import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { Link } from "react-router-dom";
import Sidebar from "./SideBar";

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

  const { studentId, branch, classYear } = location.state || {};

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
        console.log("Fetched Subjects:", response.data);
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

      console.log("Updated Subjects:", updatedSubjects);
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
      console.log("Selected Subjects on Submit:", selectedSubjects);

      const formattedSubjects = [
        ...selectedSubjects.main,
        ...selectedSubjects.elective,
      ];

      const response = await axios.put(
        `http://localhost:5000/api/students/${studentId}`,
        { subjects: formattedSubjects }
      );

      console.log(response.data);
      navigate("/feedback", { state: { studentId } });
    } catch (error) {
      console.error("Error saving subjects", error);
      setErrorMessage("Error saving subjects. Please try again later.");
    }
  };

  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1 bg-gray-100">
        <div className="bg-blue-600 text-white p-4">
          <div className="text-center mb-2">Step 2: Subjects Selection</div>
          <div className="w-full h-2 bg-gray-300">
            <div className="w-1/3 h-full bg-blue-500"></div>
          </div>
        </div>

        <div className="mt-6">
          <h3 className="text-lg font-semibold text-gray-800">Main Subjects</h3>
          <div className="mt-4">
            {subjects
              .filter((subject) => subject.type === "main")
              .map((subject) => (
                <div
                  key={subject._id}
                  className="flex items-center space-x-2 mb-2"
                >
                  <input
                    type="checkbox"
                    className="form-checkbox h-5 w-5 text-blue-600"
                    checked={selectedSubjects.main.some(
                      (item) => item.subject_id === subject._id
                    )}
                    onChange={() => handleSubjectChange("main", subject._id)}
                  />
                  <span className="text-gray-700">{subject.name}</span>
                </div>
              ))}
          </div>
        </div>

        <div className="mt-6">
          <h3 className="text-lg font-semibold text-gray-800">
            Elective Subjects
          </h3>
          <div className="mt-4">
            {subjects
              .filter((subject) => subject.type === "elective")
              .map((subject) => (
                <div
                  key={subject._id}
                  className="flex items-center space-x-2 mb-2"
                >
                  <input
                    type="checkbox"
                    className="form-checkbox h-5 w-5 text-blue-600"
                    checked={selectedSubjects.elective.some(
                      (item) => item.subject_id === subject._id
                    )}
                    onChange={() =>
                      handleSubjectChange("elective", subject._id)
                    }
                  />
                  <span className="text-gray-700">{subject.name}</span>
                </div>
              ))}
          </div>
        </div>

        <button
          onClick={handleSubmit}
          disabled={
            loading ||
            (selectedSubjects.main.length === 0 &&
              selectedSubjects.elective.length === 0)
          }
          className="mt-6 bg-blue-600 text-white py-2 px-4 rounded-lg disabled:bg-gray-400"
        >
          {loading ? "Submitting..." : "Next"}
        </button>
      </main>
    </div>
  );
};

export default SubjectSelection;
