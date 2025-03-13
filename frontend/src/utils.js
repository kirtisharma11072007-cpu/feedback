import axios from 'axios'

const baseURL = import.meta.env.VITE_API_URL
const instance = axios.create({
  baseURL: baseURL,
  timeout: 5000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

const publicRoutes = [
  '/api/login',
  '/api/institution',
  '/api/notifications/public/login',
  '/api/branches',
  '/api/years',
  '/api/divisions',
  '/api/batches',
  '/api/subjects',
  '/api/allocations/anonymous',
  '/api/anonymous-student',
  '/api/questions',
  '/api/allocations',
  '/api/feedbacks',
  '/api/feedback',
  '/api/auth/me',
  '/api/feedbacks/public/submit',
]

instance.interceptors.request.use(
  (config) => {
    if (publicRoutes.some((route) => config.url.includes(route))) {
      return config
    }

    const token = localStorage.getItem('token')?.trim()
    if (!token) {
      return Promise.reject(new Error('No authentication token found'))
    }

    config.headers.Authorization = `Bearer ${token}`
    return config
  },
  (error) => {
    return Promise.reject(error)
  },
)

instance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      !publicRoutes.some((route) => error.config.url.includes(route))
    ) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      localStorage.removeItem('userRole')
      localStorage.removeItem('designation')
      localStorage.removeItem('adminId')

      const errorMessage = error.response.data?.message || 'Session expired. Please login again.'
      window.location.href = `/login?error=${encodeURIComponent(errorMessage)}`
    }
    return Promise.reject(error)
  },
)

export default instance

export const formatDate = (date) => {
  if (!date) return ''
  return new Date(date).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}
