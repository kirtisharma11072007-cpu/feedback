import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'

const SessionMonitor = () => {
  const navigate = useNavigate()

  useEffect(() => {
    const checkSession = () => {
      const token = localStorage.getItem('token')
      const isIntentionalLogout = localStorage.getItem('intentionalLogout')

      if (!token && !isIntentionalLogout) {
        toast.error('Session expired. Please login again.')
        navigate('/login')
        return
      }

      if (token) {
        try {
          const payload = JSON.parse(atob(token.split('.')[1]))
          if (payload.exp * 1000 < Date.now()) {
            localStorage.clear()
            toast.error('Session expired. Please login again.')
            navigate('/login')
          }
        } catch (error) {
          console.error('Token validation error:', error)
          localStorage.clear()
          navigate('/login')
        }
      }
    }

    const interval = setInterval(checkSession, 30000)
    checkSession() // Initial check

    return () => clearInterval(interval)
  }, [navigate])

  return null
}

export default SessionMonitor
