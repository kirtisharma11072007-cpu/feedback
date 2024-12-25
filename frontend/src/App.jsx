import React from "react";
import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import StudentDetails from "./components/StudentDetails";
import SubjectSelection from "./components/SubjectSelection";
import FeedbackForm from "./components/FeedbackForm";

const App = () => {
  const steps = {
    "/": 1,
    "/subject-selection": 2,
    "/feedback": 3,
  };

  const currentStep = steps[window.location.pathname] || 0;
  const totalSteps = Object.keys(steps).length;

  return (
    <Router>
     
      <Routes>
        <Route path="/" element={<StudentDetails />} />
        <Route path="/subject-selection" element={<SubjectSelection />} />
        <Route path="/feedback" element={<FeedbackForm />} />
      </Routes>
    </Router>
  );
};

export default App;
