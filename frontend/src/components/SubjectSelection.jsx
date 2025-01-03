import { useEffect, useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Sidebar from "./SideBar";
import { CFormCheck } from "@coreui/react";
import StudentContext from "./StudentContext";

const SubjectSelection = () => {
  const { studentDetails, setStudentDetails } = useContext(StudentContext);
  const { branch, year, name, rollNo, universityRollNo, batch, division } =
    studentDetails;
  const [subjects, setSubjects] = useState([]);
  const [branchName, setBranchName] = useState("");
  const [selectedSubjects, setSelectedSubjects] = useState({
    main: [],
    elective: [],
  });
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const navigate = useNavigate();

  // Fetch branch name
  useEffect(() => {
    const fetchBranchName = async () => {
      if (branch) {
        try {
          const response = await axios.get(
            `http://localhost:5000/api/branches/${branch}`
          );
          setBranchName(response.data.name);
        } catch (error) {
          console.error("Error fetching branch name:", error);
          setErrorMessage("Error fetching branch details");
        }
      }
    };

    fetchBranchName();
  }, [branch]);

  // Fetch subjects based on branch and year
  useEffect(() => {
    if (!branch || !year) {
      console.error("Branch or year missing!");
      navigate("/");
      return;
    }

    const fetchSubjects = async () => {
      setLoading(true);
      try {
        const response = await axios.get(`http://localhost:5000/api/subjects`, {
          params: { branchId: branch, year: year },
        });
        console.log("Subjects API Response:", response.data);
        if (response.data && Array.isArray(response.data)) {
          setSubjects(response.data);
        } else {
          setErrorMessage("No subjects found for the selected branch and year");
          setSubjects([]);
        }
      } catch (error) {
        console.error("Error fetching subjects:", error);
        setErrorMessage("Error fetching subjects. Please try again later.");
        setSubjects([]);
      } finally {
        setLoading(false);
      }
    };

    fetchSubjects();
  }, [branch, year, navigate]);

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
      const formattedSubjects = {
        main: selectedSubjects.main.map((subject) => ({
          subject_id: subject.subject_id,
          subject_name: subject.subject_name,
        })),
        elective: selectedSubjects.elective.map((subject) => ({
          subject_id: subject.subject_id,
          subject_name: subject.subject_name,
        })),
      };

      setStudentDetails((prevData) => ({
        ...prevData,
        subjects: formattedSubjects,
      }));

      navigate("/feedback");
    } catch (error) {
      setErrorMessage("Error saving subjects. Please try again later.");
    }
  };

  const handlePrevious = () => {
    navigate("/");
  };

  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1 bg-gray-50 p-6">
        {/* Progress bar section */}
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

        {/* Student Details Section */}
        <div className="bg-white p-6 rounded-lg shadow-lg mb-8">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Student Details
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-gray-700">
            <div>
              <strong>Name:</strong> {name}
            </div>
            <div>
              <strong>Roll No:</strong> {rollNo}
            </div>
            <div>
              <strong>Branch:</strong> {branchName || "Loading..."}
            </div>
            <div>
              <strong>Class Year:</strong> {year}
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

        {loading ? (
          <div className="text-center py-4">Loading subjects...</div>
        ) : (
          <>
            {/* Main Subjects Section */}
            {subjects.filter((subject) => subject.type === "main").length >
              0 && (
              <div className="mb-8">
                <h3 className="text-xl font-semibold text-gray-800">
                  Main Subjects
                </h3>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {subjects
                    .filter((subject) => subject.type === "main")
                    .map((subject) => (
                      <div
                        key={subject._id}
                        className="flex items-center space-x-3 p-4 border rounded-lg shadow-sm hover:bg-blue-50"
                      >
                        <CFormCheck
                          id={`main-subject-${subject._id}`}
                          label={subject.name}
                          checked={selectedSubjects.main.some(
                            (item) => item.subject_id === subject._id
                          )}
                          onChange={() =>
                            handleSubjectChange("main", subject._id)
                          }
                          className="form-checkbox h-5 w-5 text-blue-600"
                        />
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Elective Subjects Section */}
            {subjects.filter((subject) => subject.type === "elective").length >
              0 && (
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
                          id={`elective-subject-${subject._id}`}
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
            )}
          </>
        )}

        {/* Error Message */}
        {errorMessage && (
          <div className="mt-4 text-red-600 text-center">{errorMessage}</div>
        )}

        {/* No Subjects Message */}
        {!loading && subjects.length === 0 && (
          <div className="text-center py-4 text-gray-600">
            No subjects found for the selected branch and year
          </div>
        )}

        {/* Buttons Section */}
        <div className="mt-8 flex justify-between items-center">
          <button
            onClick={handlePrevious}
            className="bg-gray-600 text-white py-2 px-6 rounded-lg"
          >
            Previous
          </button>
          <button
            onClick={handleSubmit}
            className="bg-blue-600 text-white py-2 px-6 rounded-lg"
            disabled={loading || subjects.length === 0}
          >
            Next
          </button>
        </div>
      </main>
    </div>
  );
};

export default SubjectSelection;
