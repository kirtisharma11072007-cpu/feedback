import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from '../../utils'

const useTokenRefresh = () => {
  const navigate = useNavigate()
  const [lastActivity, setLastActivity] = useState(Date.now())
  const INACTIVE_TIMEOUT = 30 * 60 * 1000 // 30 minutes
  const REFRESH_INTERVAL = 14 * 60 * 1000 // 14 minutes

  useEffect(() => {
    const updateActivity = () => setLastActivity(Date.now())
    const events = ['mousedown', 'keydown', 'mousemove', 'scroll', 'touchstart']

    events.forEach((event) => {
      document.addEventListener(event, updateActivity)
    })

    return () => {
      events.forEach((event) => {
        document.removeEventListener(event, updateActivity)
      })
    }
  }, [])

  useEffect(() => {
    const checkInactivity = () => {
      if (Date.now() - lastActivity > INACTIVE_TIMEOUT) {
        console.log('User inactive, logging out')
        localStorage.clear()
        navigate('/login?reason=inactive')
      }
    }

    const inactivityInterval = setInterval(checkInactivity, 60000)
    return () => clearInterval(inactivityInterval)
  }, [lastActivity])

  const refreshToken = async () => {
    try {
      const response = await axios.post('/api/refresh-token')

      if (response.data.accessToken) {
        localStorage.setItem('token', response.data.accessToken)
        return true
      }
      return false
    } catch (error) {
      console.error('Token refresh failed:', error?.response?.data?.message || error.message)
      if (error?.response?.status === 401 || error?.response?.status === 403) {
        localStorage.clear()
        navigate('/login?reason=expired')
      }
      return false
    }
  }

  useEffect(() => {
    const interval = setInterval(refreshToken, REFRESH_INTERVAL)
    return () => clearInterval(interval)
  }, [navigate])

  return { refreshToken }
}

export default useTokenRefresh
