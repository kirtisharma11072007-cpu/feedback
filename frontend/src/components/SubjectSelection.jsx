import { useEffect, useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "../utils"; // Update import to use configured axios instance
import Sidebar from "./SideBar";
import { CFormCheck } from "@coreui/react";
import StudentContext from "./StudentContext";

const SubjectSelection = () => {
  const { studentDetails, setStudentDetails } = useContext(StudentContext);
  const { name, rollNo, universityRollNo, batch, division, branch, year, batch_id, branch_id, division_id, year_id } =
    studentDetails;
  const [subjects, setSubjects] = useState([]);
  const [selectedSubjects, setSelectedSubjects] = useState({
    main: [],
    elective: [],
  });
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const fetchSubjects = async () => {
      setLoading(true);
      try {
        const response = await axios.get("http://localhost:5000/api/subjects");
        if (response.data && Array.isArray(response.data)) {
          const sortedSubjects = response.data.sort((a, b) =>
            a.name.localeCompare(b.name)
          );
          setSubjects(sortedSubjects);
        } else {
          setErrorMessage("No subjects found.");
          setSubjects([]);
        }
      } catch (error) {
        setErrorMessage("Error fetching subjects. Please try again later.");
        setSubjects([]);
      } finally {
        setLoading(false);
      }
    };

    fetchSubjects();
  }, []);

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
    if (selectedSubjects.main.length === 0 && selectedSubjects.elective.length === 0) {
      setErrorMessage("Please select at least one subject.");
      return;
    }

    try {
      const studentData = {
        name: studentDetails.name,
        rollNo: studentDetails.rollNo,
        universityRollNo: studentDetails.universityRollNo,
        subjects: {
          main: selectedSubjects.main.map((subject) => ({
            subject_id: subject.subject_id,
            subject_name: subject.subject_name,
          })),
          elective: selectedSubjects.elective.map((subject) => ({
            subject_id: subject.subject_id,
            subject_name: subject.subject_name,
          })),
        },
        batch_id: studentDetails.batch,
        branch_id: studentDetails.branch,
        division_id: studentDetails.division,
        year_id: studentDetails.year,
      };

      const response = await axios.post("/registers/students", studentData);

      setStudentDetails(prev => ({
        ...prev,
        _id: response.data._id,
        subjects: studentData.subjects
      }));

      navigate("/feedback");
    } catch (error) {
      console.error("Error saving student data:", error);
      setErrorMessage(error.response?.data?.message || "Error saving student data. Please try again.");
    }
  };

  const handlePrevious = () => {
    navigate("/");
  };

  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1 bg-gray-50 p-6">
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

        <div className="bg-white p-6 rounded-lg shadow-lg mb-8">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Student Details
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-gray-700">
            <div>
              <strong>Name:</strong> {studentDetails.name}
            </div>
            <div>
              <strong>Roll No:</strong> {studentDetails.rollNo}
            </div>
            <div>
              <strong>Branch:</strong> {studentDetails.branchName}
            </div>
            <div>
              <strong>Class Year:</strong> {studentDetails.yearName}
            </div>
            <div>
              <strong>Univ Roll No:</strong> {studentDetails.universityRollNo}
            </div>
            <div>
              <strong>Division:</strong> {studentDetails.divisionName}
            </div>
            <div>
              <strong>Batch:</strong> {studentDetails.batchName}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-4">Loading subjects...</div>
        ) : (
          <>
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
                        className="flex items-center space-x-3 p-4 border rounded-lg shadow-sm hover:bg-blue-50 overflow-hidden"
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
                        className="flex items-center space-x-3 p-4 border rounded-lg shadow-sm hover:bg-blue-50 overflow-hidden"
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

        {errorMessage && (
          <div className="mt-4 text-red-600 text-center">{errorMessage}</div>
        )}

        {!loading && subjects.length === 0 && (
          <div className="text-center py-4 text-gray-600">
            No subjects found for the selected branch and year
          </div>
        )}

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
