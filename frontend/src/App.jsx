import React from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import StudentDetails from './components/StudentDetails';
import SubjectSelection from './components/SubjectSelection';
import FeedbackForm from './components/FeedbackForm';

const App = () => {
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
