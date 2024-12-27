// src/pages/ThankYouPage.js
import React from 'react';

const ThankYouPage = () => {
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
