import React from "react";
import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import "@coreui/coreui/dist/css/coreui.min.css"; // For CoreUI styling
import StudentDetails from "./components/StudentDetails";
import SubjectSelection from "./components/SubjectSelection";
import FeedbackForm from "./components/FeedbackForm";
import Thankyou from "./components/Thankyou"

const App = () => {
  const steps = {
    "/": 1, // Step 1: Login (Student Details)
    "/subject-selection": 2, // Step 2: Select Subjects
    "/feedback": 3, // Step 3: Feedback Form
  };

  const currentStep = steps[window.location.pathname] || 0;
  const totalSteps = Object.keys(steps).length;

  return (
    <Router>
      <Routes>
        <Route path="/" element={<StudentDetails />} />
        <Route path="/subject-selection" element={<SubjectSelection />} />
        <Route path="/feedback" element={<FeedbackForm />} />
        <Route path="/Thankyou" element={<Thankyou />} />
      </Routes>
    </Router>
  );
};

export default App;
