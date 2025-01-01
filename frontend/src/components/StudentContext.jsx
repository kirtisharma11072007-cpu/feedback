import { createContext, useContext, useState, useEffect } from "react";

// Create context for student details and authentication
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
      main: [{ subject_id: "", subject_name: "" }],
      elective: [{ subject_id: "", subject_name: "" }],
    },
  });

  const [user, setUser] = useState(null); // To store logged-in user data
  const [isAuthenticated, setIsAuthenticated] = useState(false); // To track authentication status

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    if (storedUser) {
      setUser(storedUser); // Set user from localStorage if exists
      setIsAuthenticated(true); // Mark user as authenticated
    }
  }, []);

  const login = (userData) => {
    localStorage.setItem("user", JSON.stringify(userData));
    setUser(userData);
    setIsAuthenticated(true);
  };

  const logout = () => {
    localStorage.removeItem("user");
    setUser(null);
    setIsAuthenticated(false);
  };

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
        main: [{ subject_id: "", subject_name: "" }],
        elective: [{ subject_id: "", subject_name: "" }],
      },
    });
  };

  return (
    <StudentContext.Provider
      value={{
        studentDetails,
        setStudentDetails,
        resetStudentDetails,
        isAuthenticated,
        user,
        login,
        logout,
      }}
    >
      {children}
    </StudentContext.Provider>
  );
};

export const useAuth = () => useContext(StudentContext);
export default StudentContext;
