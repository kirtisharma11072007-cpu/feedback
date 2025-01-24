import axios from 'axios'

const instance = axios.create({
  baseURL: 'http://localhost:5000',
  timeout: 5000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

const publicRoutes = [
  '/api/institution',
  '/api/registers/students',
  '/api/subjects',
  '/api/branches',
  '/api/years',
  '/api/divisions',
  '/api/batches',
]

instance.interceptors.request.use(
  (config) => {
    // Skip token for public routes
    if (publicRoutes.some((route) => config.url.includes(route))) {
      return config
    }

    const token = localStorage.getItem('token')
    if (token) {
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
      const currentPath = window.location.pathname
      if (
        !currentPath.startsWith('/student-form') &&
        !currentPath.startsWith('/subject-selection') &&
        !currentPath.startsWith('/feedback')
      ) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')

        if (currentPath !== '/login') {
          if (error.response.data?.message === 'Token expired' || error.response.data?.isExpired) {
            window.location.replace('/login?error=Session expired. Please login again.')
          } else {
            window.location.replace('/login?error=Authentication failed. Please login again.')
          }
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
