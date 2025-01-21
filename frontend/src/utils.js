import axios from 'axios'

const instance = axios.create({
  baseURL: 'http://localhost:5000',
  timeout: 5000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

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
)

// Update the response interceptor to handle token expiration
instance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.response?.data?.message === 'Token expired') {
      // Clear stored credentials
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      // Redirect to login with error message
      window.location.href = '/login?error=Session expired. Please login again.'
      return Promise.reject(error)
    }

    // Handle other errors
    console.error('API Error:', error)
    return Promise.reject(error)
  },
)

export const isFormValid = (subjects, selectedTeacher) => {
  return subjects.every((subject) => selectedTeacher[subject.subject_id])
}

export default instance
