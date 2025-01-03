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
import AllocationForm from "./components/Allocation";
import axios from 'axios';

// Set default base URL for axios
axios.defaults.baseURL = 'http://localhost:5000/api';

const App = () => {
  const steps = {
    "/": 1,
    "/subject-selection": 2,
    "/feedback": 3,
    "/Thankyou": 4,
  };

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
            <Route
              path="/admin-dashboard"
              element={
                <PrivateRoute>
                  <AdminDashboard />
                </PrivateRoute>
              }
            />
            <Route path="/allocation" element={<AllocationForm />} />
            <Route path="/allocation/edit/:id" element={<AllocationForm />} />
          </Routes>
        </div>
      </Router>
    </StudentProvider>
  );
};

export default App;
