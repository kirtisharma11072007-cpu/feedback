import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { jwtDecode } from 'jwt-decode'
import '../scss/_custom.scss'

const HeaderNotifications = () => {
  const [notifications, setNotifications] = useState([])
  const navigate = useNavigate()

  useEffect(() => {
    const fetchHeaderNotifications = async () => {
      try {
        const token = localStorage.getItem('token')

        if (!token) {
          console.log('Missing token')
          return
        }

        const decodedToken = jwtDecode(token)
        const designation = decodedToken?.designation_id?._id

        console.log('Decoded token:', decodedToken)
        console.log('Raw notifications data before filtering:', { designation })

        const response = await axios.get('/api/notifications', {
          headers: { Authorization: `Bearer ${token}` },
        })

        console.log('API Response:', response.data)

        // Filter only for Headers display and visible to user's designation
        const headerNotifications = response.data.filter(notification => {
          const isHeaderDisplay = notification.displayAt === 'Headers'
          const isVisible = notification.visibleTo.includes(designation)
          const isActive = !notification.is_deleted && !notification.is_disabled

          // Log filtering details
          console.log('Notification filtering check:', {
            id: notification._id,
            displayAt: notification.displayAt,
            visibleTo: notification.visibleTo,
            includesDesignation: isVisible,
            isDeleted: notification.is_deleted,
            isDisabled: notification.is_disabled,
          })

          return isHeaderDisplay && isVisible && isActive
        })

        console.log('Filtered notifications:', headerNotifications)

        // Sort by priority
        const sortedNotifications = headerNotifications.sort((a, b) => b.priority - a.priority)
        setNotifications(sortedNotifications)
      } catch (error) {
        console.error('Error fetching notifications:', error)
      }
    }

    fetchHeaderNotifications()
    const interval = setInterval(fetchHeaderNotifications, 60000)
    return () => clearInterval(interval)
  }, [])

  const handleNotificationClick = () => {
    navigate('/notification-list')
  }

  if (!notifications.length) return null

  return (
    <div className="header-notifications-wrapper">
      <div className="header-notifications">
        <div className="marquee-container">
          <div className="marquee-content">
            {notifications.map((notification) => (
              <button
                key={notification._id}
                onClick={handleNotificationClick}
                className="notification-item"
              >
                {notification.priority && <span className="priority-icon">⚡</span>}
                <span className="notification-text">{notification.title}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default HeaderNotifications
