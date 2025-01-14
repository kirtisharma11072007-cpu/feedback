import React from 'react';
import { useNavigate } from 'react-router-dom';

const LoginSelection = () => {
  const navigate = useNavigate();

  const handleGuestLogin = () => {
    navigate('/student-form');
  };

  const handleAdminLogin = () => {
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="max-w-md w-full mx-4">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h2 className="text-2xl font-bold text-center mb-8">Welcome to Student Feedback System</h2>
          <div className="space-y-4">
            <button
              onClick={handleGuestLogin}
              className="w-full bg-blue-500 text-white py-3 px-4 rounded-lg hover:bg-blue-600 transition-colors"
            >
              Continue as Student
            </button>
            <button
              onClick={handleAdminLogin}
              className="w-full border border-gray-300 py-3 px-4 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Login as Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginSelection;
