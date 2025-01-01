import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import "@coreui/coreui/dist/css/coreui.min.css";
import StudentDetails from "./components/StudentDetails";
import SubjectSelection from "./components/SubjectSelection";
import FeedbackForm from "./components/FeedbackForm";
import Thankyou from "./components/Thankyou";
import Login from "./components/Login";
import AdminDashboard from "./components/AdminDashboard";
import PrivateRoute from "./components/private";
import { StudentProvider } from "./components/StudentContext";

  import Register from "./components/Regsiter";

const App = () => {
  const steps = {
    "/": 1,
    "/subject-selection": 2,
    "/feedback": 3,
    "/Thankyou": 4,
  };

                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 alSteps = Object.keys(steps).length;

  return (
    <StudentProvider>
      <Router>
        <div>
          <Routes>
            <Route path="/register" element={<Register />} />
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<StudentDetails />} />
            <Route path="/subject-selection" element={<SubjectSelection />} />
            <Route path="/feedback" element={<FeedbackForm />} />
            <Route path="/Thankyou" element={<Thankyou />} />
            <PrivateRoute path="/admin-dashboard" element={<AdminDashboard />} />
          </Routes>
        </div>
      </Router>
    </StudentProvider>
  );
};

export default App;
