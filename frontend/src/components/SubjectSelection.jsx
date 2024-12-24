import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';

const SubjectSelection = () => {
  const [subjects, setSubjects] = useState([]);
  const [selectedSubjects, setSelectedSubjects] = useState({ main: [], elective: [] });
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  const { studentId, branch, classYear } = location.state || {}; 

  useEffect(() => {
    if (!branch || !classYear) {
      console.error('Branch or Class Year is missing!');
      navigate('/'); 
      return;
    }

    const fetchSubjects = async () => {
      setLoading(true);
      try {
        const response = await axios.get('http://localhost:5000/api/subjects', {
          params: { branch, year: classYear },
        });
        console.log('Fetched Subjects:', response.data); 
        setSubjects(response.data);
      } catch (error) {
        console.error('Error fetching subjects', error);
        setErrorMessage('Error fetching subjects. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchSubjects();
  }, [branch, classYear, navigate]);

  const handleSubjectChange = (type, subjectId) => {
    setSelectedSubjects(prevState => {
      const updatedSubjects = { ...prevState };
      const subject = subjects.find(sub => sub._id === subjectId); 
      if (!subject) return prevState; 

      const subjectDetails = {
        subject_id: subject._id,
        subject_name: subject.name,
        type: subject.type
      };

      if (updatedSubjects[type].some(item => item.subject_id === subjectId)) {
        updatedSubjects[type] = updatedSubjects[type].filter(item => item.subject_id !== subjectId);
      } else {
        updatedSubjects[type].push(subjectDetails);
      }

      console.log('Updated Subjects:', updatedSubjects); 
      return updatedSubjects;
    });
  };

  const handleSubmit = async () => {
    if (selectedSubjects.main.length === 0 && selectedSubjects.elective.length === 0) {
      setErrorMessage('Please select at least one subject.');
      return;
    }

    try {
      console.log('Selected Subjects on Submit:', selectedSubjects);

      const formattedSubjects = [
        ...selectedSubjects.main,
        ...selectedSubjects.elective
      ];

      const response = await axios.put(`http://localhost:5000/api/students/${studentId}`, { subjects: formattedSubjects });

      console.log(response.data);
      navigate('/feedback', { state: { studentId } });
    } catch (error) {
      console.error('Error saving subjects', error);
      setErrorMessage('Error saving subjects. Please try again later.');
    }
  };

  return (
    <div>
      <h2>Step 2: Select Subjects</h2>
      {loading && <div>Loading subjects...</div>}
      {errorMessage && <div style={{ color: 'red' }}>{errorMessage}</div>}
      <div>
        <h3>Main Subjects</h3>
        {subjects.filter(subject => subject.type === 'main').map(subject => (
          <div key={subject._id}>
            <input
              type="checkbox"
              checked={selectedSubjects.main.some(item => item.subject_id === subject._id)}
              onChange={() => handleSubjectChange('main', subject._id)}
            />
            {subject.name}
          </div>
        ))}
      </div>
      <div>
        <h3>Elective Subjects</h3>
        {subjects.filter(subject => subject.type === 'elective').map(subject => (
          <div key={subject._id}>
            <input
              type="checkbox"
              checked={selectedSubjects.elective.some(item => item.subject_id === subject._id)}
              onChange={() => handleSubjectChange('elective', subject._id)}
            />
            {subject.name}
          </div>
        ))}
      </div>
      <button onClick={handleSubmit} disabled={loading || (selectedSubjects.main.length === 0 && selectedSubjects.elective.length === 0)}>
        {loading ? 'Submitting...' : 'Next'}
      </button>
    </div>
  );
};

export default SubjectSelection;
