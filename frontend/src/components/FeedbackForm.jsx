import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';

const FeedbackForm = () => {
  const [student, setStudent] = useState(null);
  const [teachersBySubject, setTeachersBySubject] = useState({});
  const [selectedTeacher, setSelectedTeacher] = useState({});
  const [feedback, setFeedback] = useState({});
  const location = useLocation();
  const navigate = useNavigate();

  const { studentId } = location.state || {};

  useEffect(() => {
    if (!studentId) {
      console.error('Student ID is missing!');
      navigate('/');
      return;
    }

    const fetchStudentData = async () => {
      try {
        const response = await axios.get(`http://localhost:5000/api/students/${studentId}`);
        setStudent(response.data);

        const subjectIds = response.data.subjects.map(subject => subject.subject_id);
        if (subjectIds.length > 0) {
          const teachersResponse = await axios.post('http://localhost:5000/api/teachers/bySubjectIds', { subjectIds });
          
          const teachersBySubjectMap = teachersResponse.data.reduce((acc, teacher) => {
            const { subject_id } = teacher;
            if (!acc[subject_id]) {
              acc[subject_id] = [];
            }
            acc[subject_id].push(teacher);
            return acc;
          }, {});

          setTeachersBySubject(teachersBySubjectMap);
        }

      } catch (error) {
        console.error('Error fetching student or feedback data', error);
      }
    };

    fetchStudentData();
  }, [studentId, navigate]);

  const handleTeacherChange = (subjectId, teacherId) => {
    setSelectedTeacher(prevState => ({
      ...prevState,
      [subjectId]: teacherId
    }));
  };

  const handleRatingChange = (subjectId, question, rating) => {
    setFeedback(prevState => {
      const updatedFeedback = { ...prevState };
      if (!updatedFeedback[subjectId]) updatedFeedback[subjectId] = {};
      updatedFeedback[subjectId][question] = rating;
      return updatedFeedback;
    });
  };

  const handleSubmit = async () => {
    try {
      const feedbackData = {
        student_id: studentId,
        feedback: student.subjects.map(subject => ({
          subject_id: subject.subject_id,
          teacher_id: selectedTeacher[subject.subject_id] || null,
          ratings: Array.from({ length: 10 }).map((_, index) => ({
            question: `Question ${index + 1}`,
            rating: feedback[subject.subject_id] ? feedback[subject.subject_id][`question${index + 1}`] : 1,
          })),
        })),
        submitted_at: new Date(),
      };

      await axios.post('http://localhost:5000/api/feedbacks', feedbackData);
      alert('Feedback submitted successfully!');
      navigate('/');
    } catch (error) {
      console.error('Error submitting feedback', error);
    }
  };

  if (!student) {
    return <div>Loading...</div>;
  }

  return (
    <div>
      <h2>Step 3: Provide Feedback</h2>
      {student.subjects.map(subject => (
        <div key={subject.subject_id}>
          <h3>{subject.subject_name} ({subject.type})</h3>

          <div>
            <label>Select Teacher:</label>
            <select
              onChange={e => handleTeacherChange(subject.subject_id, e.target.value)}
              value={selectedTeacher[subject.subject_id] || ''}
            >
              <option value="">Select Teacher</option>
              {teachersBySubject[subject.subject_id._id] ? (
                teachersBySubject[subject.subject_id._id].map(teacher => (
                  <option key={teacher._id} value={teacher._id}>
                    {teacher.name}
                  </option>
                ))
              ) : (
                <option value="">No teachers available</option>
              )}
            </select>
          </div>

          <div>
            {Array.from({ length: 10 }).map((_, index) => (
              <div key={index}>
                <label>Question {index + 1}</label>
                <select
                  onChange={e => handleRatingChange(subject.subject_id, `question${index + 1}`, e.target.value)}
                  value={feedback[subject.subject_id] ? feedback[subject.subject_id][`question${index + 1}`] : 1}
                >
                  <option value="1">1</option>
                  <option value="2">2</option>
                  <option value="3">3</option>
                  <option value="4">4</option>
                  <option value="5">5</option>
                </select>
              </div>
            ))}
          </div>
        </div>
      ))}

      <button onClick={handleSubmit}>Submit Feedback</button>
    </div>
  );
};

export default FeedbackForm;
