import axios from 'axios'

const baseURL = import.meta.env.VITE_API_URL

const instance = axios.create({
  baseURL,
  timeout: 5000,
  withCredentials: true, // Ensures cookies are sent for authentication
  headers: {
    'Content-Type': 'application/json',
  },
})

// Ensure each request includes the latest token
instance.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`
  }
  return config
})

// Handle token refresh and errors
instance.interceptors.response.use(
  (response) => {
    const newToken = response.headers['new-access-token']
    if (newToken) {
      localStorage.setItem('token', newToken)
    }
    return response
  },
  async (error) => {
    const originalRequest = error.config

    if (
      error.response?.status === 401 &&
      error.response?.data?.code === 'TOKEN_EXPIRED' &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true
      try {
        const refreshResponse = await instance.post('/api/refresh-token')
        const newToken = refreshResponse.data.accessToken

        if (newToken) {
          localStorage.setItem('token', newToken)
          return instance(originalRequest) // Retry original request
        }
      } catch (refreshError) {
        console.error('Token refresh failed:', refreshError)
        localStorage.clear()
        window.location.replace('/login?expired=true') // Use replace() instead of href
        return Promise.reject(refreshError)
      }
    }

    if (
      error.response?.status === 401 &&
      ['SESSION_EXPIRED', 'INVALID_TOKEN', 'CSRF_MISSING'].includes(error.response?.data?.code)
    ) {
      localStorage.clear()
      window.location.replace('/login?expired=true')
      return Promise.reject(error)
    }

    return Promise.reject(error)
  }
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
