import React from "react";
import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import "@coreui/coreui/dist/css/coreui.min.css";
import StudentDetails from "./components/StudentDetails";
import SubjectSelection from "./components/SubjectSelection";
import Login from "./components/Login";
import FeedbackForm from "./components/FeedbackForm";
import Thankyou from "./components/Thankyou";
import Register from "./components/Regsiter";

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
      <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<StudentDetails />} />
        <Route path="/subject-selection" element={<SubjectSelection />} />
        <Route path="/feedback" element={<FeedbackForm />} />
        <Route path="/Thankyou" element={<Thankyou />} />
      </Routes>
    </Router>
  );
};

export default App;
