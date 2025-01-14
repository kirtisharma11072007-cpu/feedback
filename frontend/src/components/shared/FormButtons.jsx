import React from 'react';

const FormButtons = ({ onPrevious, onNext, nextLabel = "Next", loading = false }) => {
  return (
    <div className="flex justify-between mt-4">
      <button
        type="button"
        onClick={onPrevious}
        className="px-6 py-2 bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
      >
        Previous
      </button>
      <button
        type="button"
        onClick={onNext}
        disabled={loading}
        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? "Loading..." : nextLabel}
      </button>
    </div>
  );
};

export default FormButtons;
