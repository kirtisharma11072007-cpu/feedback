import axios from 'axios';

const instance = axios.create({
  baseURL: 'http://localhost:5000',
  timeout: 5000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  }
});

instance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      // Change to match backend expectation
      config.headers['x-auth-token'] = token
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  },
);

// Add interceptor for error handling
instance.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error);
    if (!error.response) {
      // Network or server error
      console.error('Network Error - Please check if the backend server is running');
    }
    return Promise.reject(error);
  }
);

export const isFormValid = (subjects, selectedTeacher) => {
  return subjects.every((subject) => selectedTeacher[subject.subject_id])
}

export default instance;
