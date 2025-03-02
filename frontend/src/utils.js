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

const publicRoutes = ['/api/login', '/api/institution', '/api/notifications/public/login']

instance.interceptors.request.use(
  (config) => {
    // Don't add token for public routes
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
    if (error.response?.status === 401) {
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
