import React, { useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import StudentContext from "./StudentContext"; // Assuming the correct import path

const ThankYouPage = () => {
  const navigate = useNavigate();
  const { resetStudentDetails } = useContext(StudentContext); // Corrected function name

  useEffect(() => {
    // Clear the student context when the user reaches the ThankYouPage
    resetStudentDetails();

    // Push a new state to the browser history to prevent going back
    window.history.pushState(null, "", window.location.href);

    // Handle back button press and redirect to the first page (home or dashboard)
    const handlePopState = () => {
      navigate('/'); // Redirect to the first page (home/dashboard)
    };

    // Add event listener for the back button
    window.addEventListener('popstate', handlePopState);

    // Cleanup the event listener when the component is unmounted
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [navigate]); // Removed resetStudentDetails from dependency array to prevent infinite loop

  return (
    <div className="flex justify-center items-center h-screen bg-blue-100">
      <div className="text-center bg-white p-8 rounded-lg shadow-lg max-w-sm w-full">
        <h1 className="text-3xl font-semibold text-blue-600">Thank You!</h1>
        <p className="text-lg text-gray-700 mt-4">
          Your feedback has been successfully submitted.
        </p>
        <p className="text-sm text-gray-600 mt-2">
          We appreciate your time and input. Your feedback helps us improve.
        </p>
        <div className="mt-6">
          <button
            onClick={() => window.location.href = '/'} // Navigate to home or dashboard
            className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700"
          >
            Go to Home
          </button>
        </div>
      </div>
    </div>
  );
};

export default ThankYouPage;
