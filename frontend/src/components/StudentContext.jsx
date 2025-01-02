import { createContext, useContext, useState, useEffect } from "react";
import PropTypes from "prop-types";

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

  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    if (storedUser) {
      setUser(storedUser);
      setIsAuthenticated(true);
    }
  }, []);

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

  const [authState, setAuthState] = useState({
    token: localStorage.getItem("token") || null,
    email: null,
  });

  const login = ({ token, email }) => {
    setAuthState({ token, email });
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify({ email }));
    setIsAuthenticated(true);
  };

  const logout = () => {
    setAuthState({ token: null, email: null });
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setIsAuthenticated(false);
  };

  return (
    <StudentContext.Provider
      value={{
        studentDetails,
        setStudentDetails,
        resetStudentDetails,
        isAuthenticated,
        user,
        authState,
        login,
        logout,
      }}
    >
      {children}
    </StudentContext.Provider>
  );
};

StudentProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

export const useAuth = () => useContext(StudentContext);
export default StudentContext;
