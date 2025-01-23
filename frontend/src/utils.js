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

instance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear stored credentials
      localStorage.removeItem('token')
      localStorage.removeItem('user')

      // Get current path
      const currentPath = window.location.pathname

      // Only redirect if not already on login page
      if (currentPath !== '/login') {
        // Check for expired token
        if (error.response.data?.message === 'Token expired' || error.response.data?.isExpired) {
          window.location.replace('/login?error=Session expired. Please login again.')
        } else {
          window.location.replace('/login?error=Authentication failed. Please login again.')
        }
      }
    }
    return Promise.reject(error)
  },
)

export const isFormValid = (subjects, selectedTeacher) => {
  return subjects.every((subject) => selectedTeacher[subject.subject_id])
}

export default instance
