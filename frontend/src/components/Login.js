import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from './StudentContext.jsx'
import axios from '../utils'
import {
  CButton,
  CCard,
  CCardBody,
  CCol,
  CContainer,
  CForm,
  CFormInput,
  CInputGroup,
  CInputGroupText,
  CRow,
  CSpinner,
  CBadge,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilLockLocked, cilUser, cilPhone, cilAt, cilGlobeAlt } from '@coreui/icons'
import { toast } from 'react-toastify'

const Login = () => {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [institution, setInstitution] = useState(null)
  const [notifications, setNotifications] = useState([])
  const [userRole, setUserRole] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [mobileNumber, setMobileNumber] = useState('')
  const [events, setEvents] = useState([])

  // Add states for loading indicators and pagination
  const [loading, setLoading] = useState({
    notifications: true,
    events: true,
    institution: true,
  })
  const [visibleNotifications, setVisibleNotifications] = useState(5)
  const [visibleEvents, setVisibleEvents] = useState(3)
  const [totalNotifications, setTotalNotifications] = useState(0)
  const [totalEvents, setTotalEvents] = useState(0)

  const navigate = useNavigate()
  const location = useLocation()
  const { login, isAuthenticated } = useAuth()

  useEffect(() => {
    const role = localStorage.getItem('Guest')
    setUserRole(role)
  }, [])

  useEffect(() => {
    if (isAuthenticated) {
      const intendedPath = location.state?.from?.pathname || '/dashboard'
      navigate(intendedPath, { replace: true })
    }
  }, [isAuthenticated, navigate, location])

  useEffect(() => {
    const fetchInstitution = async () => {
      setLoading((prev) => ({ ...prev, institution: true }))
      try {
        const response = await axios.get('/api/institution')
        setInstitution(response.data)
      } catch (err) {
        console.error('Error fetching institution:', err)
      } finally {
        setLoading((prev) => ({ ...prev, institution: false }))
      }
    }
    fetchInstitution()
  }, [])

  useEffect(() => {
    const fetchNotifications = async () => {
      setLoading((prev) => ({ ...prev, notifications: true }))
      try {
        const response = await axios.get('/api/notifications/public/login')
        console.log('Fetched notifications:', response.data)
        const loginNotifications = response.data.filter(
          (notification) => !notification.is_deleted && !notification.is_disabled,
        )
        setTotalNotifications(loginNotifications.length)
        setNotifications(loginNotifications)
        if (loginNotifications.length > 0) {
          setDateFrom(loginNotifications[0].dateFrom)
        }
      } catch (err) {
        console.error('Error fetching notifications:', err)
      } finally {
        setLoading((prev) => ({ ...prev, notifications: false }))
      }
    }
    fetchNotifications()
  }, [])

  useEffect(() => {
    const fetchEvents = async () => {
      setLoading((prev) => ({ ...prev, events: true }))
      try {
        const response = await axios.get('/api/events')
        // Sort events by start date (newest first)
        const sortedEvents = response.data.sort(
          (a, b) => new Date(b.dateRange.startDate) - new Date(a.dateRange.startDate),
        )
        setEvents(sortedEvents)
        setTotalEvents(sortedEvents.length)
      } catch (err) {
        console.error('Error fetching events:', err)
      } finally {
        setLoading((prev) => ({ ...prev, events: false }))
      }
    }
    fetchEvents()
  }, [])

  // Helper function to format date
  const formatDate = (dateString) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  }

  const handleShowMoreNotifications = () => {
    setVisibleNotifications((prev) =>
      prev + 5 > totalNotifications ? totalNotifications : prev + 5,
    )
  }

  const handleShowMoreEvents = () => {
    setVisibleEvents((prev) => (prev + 3 > totalEvents ? totalEvents : prev + 3))
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')

    try {
      const response = await axios.post('/api/login', {
        mobileNumber: mobileNumber.trim(),
        password: password,
      })

      if (response.data.accessToken) {
        // Store data in localStorage
        localStorage.setItem('token', response.data.accessToken)
        localStorage.setItem('userRole', response.data.role)
        localStorage.setItem('designation', response.data.designation)
        localStorage.setItem('adminId', response.data.userId)
        localStorage.setItem(
          'user',
          JSON.stringify({
            mobileNumber: response.data.mobileNumber,
            role: response.data.role,
            designation: response.data.designation,
            id: response.data.userId,
          }),
        )

        toast.success(response.data.message || 'Login successful!')

        // Update auth context and navigate
        await login({
          token: response.data.accessToken,
          mobileNumber: response.data.mobileNumber,
          role: response.data.role,
        })

        // Force navigation after a short delay to ensure context updates
        setTimeout(() => {
          const intendedPath = location.state?.from?.pathname || '/dashboard'
          navigate(intendedPath, { replace: true })
        }, 100)
      } else {
        setError('Invalid login response')
      }
    } catch (err) {
      console.error('Login error:', err.response?.data || err)
      setError(err.response?.data?.message || 'Invalid credentials')
      toast.error(err.response?.data?.message || 'Login failed')
    }
  }

  const renderLoadingSpinner = () => (
    <div className="d-flex justify-content-center align-items-center p-4">
      <CSpinner color="primary" />
    </div>
  )

  return (
    <div className="min-vh-100 d-flex flex-column ">
      {loading.institution ? (
        <div className="bg-primary text-center py-5">{renderLoadingSpinner()}</div>
      ) : (
        institution && (
          <div
            className="bg-primary text-white py-4"
            style={{
              transition: 'all 0.5s ease',
              background: 'linear-gradient(120deg, #1e4d8c 0%, #2986cc 100%)',
              backgroundSize: '200% 200%',
              animation: 'gradientShift 15s ease infinite',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background:
                  'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.1) 0%, transparent 60%)',
                animation: 'pulseGlow 3s ease-in-out infinite',
              }}
            />
            <div className="text-center position-relative d-flex flex-row justify-content-center align-items-center">
              {/* Primary Logo - Left */}
              <div
                className="mb-3 me-4 d-inline-block rounded-circle bg-white shadow-lg"
                style={{
                  width: '140px',
                  height: '140px',
                  padding: '25px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: 'translateY(0)',
                  transition: 'all 0.3s ease',
                  animation: 'floatEffect 3s ease-in-out infinite',
                  border: '5px solid rgba(255,255,255,0.3)',
                  boxShadow: '0 15px 35px rgba(0,0,0,0.2), inset 0 0 25px rgba(0,0,0,0.1)',
                  position: 'relative',
                  background: 'linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%)',
                }}
              >
                <div className="shine-effect"></div>
                <img
                  src={(institution.logo_path)}
                  alt="Primary Logo"
                  style={{
                    width: '85px',
                    height: '85px',
                    objectFit: 'contain',
                    transition: 'transform 0.3s ease',
                    filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.15))',
                    animation: 'rotateLogo 30s linear infinite',
                  }}
                  onError={(e) => {
                    e.target.onerror = null
                  }}
                />
              </div>

              {/* Institution Name - Center */}
              <div className="text-center mx-4">
                <p
                  className="mb-2 text-white-50 text-uppercase letter-spacing-2 small fw-bold"
                  style={{
                    margin: 0,
                    opacity: 0,
                    animation: 'fadeInUp 0.5s ease-out 0.3s forwards',
                    textShadow: '0 2px 4px rgba(0,0,0,0.1)',
                  }}
                >
                  {institution.welcome_page.society_name}
                </p>
                <h1
                  className="h3 mb-0 fw-bold text-white"
                  style={{
                    letterSpacing: '-0.5px',
                    opacity: 0,
                    animation: 'fadeInUp 0.5s ease-out 0.5s forwards',
                    textShadow: '0 2px 4px rgba(0,0,0,0.2)',
                  }}
                >
                  {institution.welcome_page.college_name}
                </h1>
              </div>

              {/* Secondary Logo - Right */}
              <div
                className="mb-3 ms-4 d-inline-block rounded-circle bg-white shadow-lg"
                style={{
                  width: '140px',
                  height: '140px',
                  padding: '25px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: 'translateY(0)',
                  transition: 'all 0.3s ease',
                  animation: 'floatEffect 3s ease-in-out infinite 0.5s',
                  border: '5px solid rgba(255,255,255,0.3)',
                  boxShadow: '0 15px 35px rgba(0,0,0,0.2), inset 0 0 25px rgba(0,0,0,0.1)',
                  position: 'relative',
                  background: 'linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%)',
                }}
              >
                <div className="shine-effect"></div>
                <img
                  src={(institution.secondary_logo_path)}
                  alt="Secondary Logo"
                  style={{
                    width: '85px',
                    height: '85px',
                    objectFit: 'contain',
                    transition: 'transform 0.3s ease',
                    filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.15))',
                    animation: 'rotateLogo 30s linear infinite reverse',
                  }}
                  onError={(e) => {
                    e.target.onerror = null
                  }}
                />
              </div>
            </div>
          </div>
        )
      )}
      <style>{`
          @keyframes gradientShift {
            0% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
          }
          @keyframes pulseGlow {
            0% { opacity: 0.4; }
            50% { opacity: 0.7; }
            100% { opacity: 0.4; }
          }
          @keyframes floatEffect {
            0% { transform: translateY(0px) scale(1); }
            50% { transform: translateY(-10px) scale(1.02); }
            100% { transform: translateY(0px) scale(1); }
          }
          @keyframes fadeInUp {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
          }
          @keyframes rotateLogo {
            0% { transform: perspective(1000px) rotateY(0deg); }
            100% { transform: perspective(1000px) rotateY(360deg); }
          }
          .shine-effect {
            position: absolute;
            top: -100%;
            left: -100%;
            width: 300%;
            height: 300%;
            background: linear-gradient(
              45deg,
              rgba(255,255,255,0) 0%,
              rgba(255,255,255,0.1) 50%,
              rgba(255,255,255,0) 100%
            );
            animation: shine 3s infinite;
          }
          @keyframes shine {
            0% { transform: translateX(-100%) rotate(45deg); }
            100% { transform: translateX(100%) rotate(45deg); }
          }
          @keyframes titleGlow {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.8; }
          }
          @keyframes shake {
            10%, 90% { transform: translateX(-1px); }
            20%, 80% { transform: translateX(2px); }
            30%, 50%, 70% { transform: translateX(-4px); }
            40%, 60% { transform: translateX(4px); }
          }
          .card-hover-effect:hover {
            transform: translateY(-5px);
            box-shadow: 0 15px 30px rgba(0,0,0,0.1) !important;
          }

          .input-group-hover:hover .text-primary {
            transform: scale(1.1);
          }

          .input-group-hover:focus-within .text-primary {
            transform: scale(1.1);
            color: #1e4d8c !important;
          }

          .btn-gradient:hover {
            transform: translateY(-2px);
            box-shadow: 0 5px 15px rgba(41, 134, 204, 0.4);
          }

          .btn-gradient:active {
            transform: translateY(0);
          }
          .btn-gradient::before {
            content: '';
            position: absolute;
            top: -50%;
            left: -50%;
            width: 200%;
            height: 200%;
            background: linear-gradient(
              45deg,
              transparent,
              rgba(255,255,255,0.1),
              transparent
            );
            transform: rotate(45deg);
            animation: btnShine 3s infinite;
          }
          @keyframes btnShine {
            0% { transform: translateX(-100%) rotate(45deg); }
            100% { transform: translateX(100%) rotate(45deg); }
          }
          .notification-wrapper {
            scrollbar-width: thin;
            scrollbar-color: rgba(155, 155, 155, 0.5) transparent;
          }

          .notification-wrapper::-webkit-scrollbar {
            width: 6px;
          }

          .notification-wrapper::-webkit-scrollbar-track {
            background: transparent;
          }

          .notification-wrapper::-webkit-scrollbar-thumb {
            background-color: rgba(155, 155, 155, 0.5);
            border-radius: 20px;
            border: transparent;
          }

          .notification-card {
            box-shadow: 0 2px 4px rgba(0,0,0,0.05);
          }

          .notification-card:hover {
            transform: translateY(-2px) !important;
            box-shadow: 0 4px 8px rgba(0,0,0,0.1);
          }

          .notification-icon {
            padding: 8px;
            border-radius: 50%;
            background: linear-gradient(45deg, #1e4d8c, #2986cc);
          }

          .notification-scroll {
            scrollbar-width: thin;
            scrollbar-color: #e0e0e0 transparent;
            -ms-overflow-style: none; /* IE and Edge */
            scrollbar-width: thin; /* Firefox */
          }

          .notification-scroll::-webkit-scrollbar {
            width: 4px;
          }

          .notification-scroll::-webkit-scrollbar-track {
            background: transparent;
          }

          .notification-scroll::-webkit-scrollbar-thumb {
            background-color: #e0e0e0;
            border-radius: 4px;
          }

          .notification-item {
            cursor: pointer;
          }

          .notification-item:hover {
            transform: translateX(5px);
          }

          .notification-badge {
            width: 40px;
            height: 40px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: linear-gradient(45deg, #1e4d8c, #2986cc);
          }

          .event-scroll {
            scrollbar-width: thin;
            scrollbar-color: #e0e0e0 transparent;
            -ms-overflow-style: none; /* IE and Edge */
            scrollbar-width: thin; /* Firefox */
          }

          .event-scroll::-webkit-scrollbar {
            width: 4px;
          }

          .event-scroll::-webkit-scrollbar-track {
            background: transparent;
          }

          .event-scroll::-webkit-scrollbar-thumb {
            background-color: #e0e0e0;
            border-radius: 4px;
          }

          .event-item {
            cursor: pointer;
          }

          .event-item:hover {
            transform: translateX(5px);
          }

          .count-badge {
            border-radius: 12px;
            padding: 0.2em 0.6em;
            font-size: 0.75rem;
          }

          .show-more-button {
            transition: all 0.2s ease;
            background: linear-gradient(45deg, #f8f9fa, #e9ecef);
          }

          .show-more-button:hover {
            background: linear-gradient(45deg, #e9ecef, #dee2e6);
            transform: translateY(-2px);
          }
        `}</style>

      <div className="flex-grow-1 d-flex align-items-center py-5">
        <CContainer className="position-relative">
          <CRow className="justify-content-between">
            <CCol md={6} lg={5} xl={5}>
              <CCard
                className="border-0 shadow-lg rounded-4 overflow-hidden card-hover-effect"
                style={{
                  transform: 'translateY(0)',
                  background: 'rgba(255, 255, 255, 0.95)',
                  backdropFilter: 'blur(10px)',
                }}
              >
                <CCardBody className="p-5">
                  <CForm>
                    <h3
                      className="text-center mb-4 fw-bold"
                      style={{
                        background: 'linear-gradient(45deg, #1e4d8c, #2986cc)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        animation: 'titleGlow 2s ease-in-out infinite',
                      }}
                    >
                      Welcome Back
                    </h3>
                    {error && (
                      <div
                        className="alert alert-danger py-2 fade show"
                        role="alert"
                        style={{
                          animation: 'shake 0.5s cubic-bezier(.36,.07,.19,.97) both',
                        }}
                      >
                        {error}
                      </div>
                    )}
                    <CInputGroup className="mb-4 input-group-hover">
                      <CInputGroupText className=" border-0 text-primary">
                        <CIcon icon={cilUser} style={{ transition: 'transform 0.3s ease' }} />
                      </CInputGroupText>
                      <CFormInput
                        placeholder="Mobile Number"
                        autoComplete="tel"
                        value={mobileNumber}
                        onChange={(e) => setMobileNumber(e.target.value)}
                        className="py-3 border-0 "
                        style={{
                          transition: 'all 0.3s ease',
                          boxShadow: 'none',
                        }}
                      />
                    </CInputGroup>
                    <CInputGroup className="mb-4 input-group-hover">
                      <CInputGroupText className=" border-0 text-primary">
                        <CIcon icon={cilLockLocked} style={{ transition: 'transform 0.3s ease' }} />
                      </CInputGroupText>
                      <CFormInput
                        type="password"
                        placeholder="Password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="py-3 border-0"
                        style={{
                          transition: 'all 0.3s ease',
                          boxShadow: 'none',
                        }}
                      />
                    </CInputGroup>
                    <CButton
                      color="primary"
                      className="px-4 w-100 py-3 text-uppercase fw-bold mb-3 btn-gradient"
                      onClick={handleLogin}
                      style={{
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        background: 'linear-gradient(45deg, #1e4d8c, #2986cc)',
                      }}
                    >
                      Sign In
                    </CButton>
                    <CButton
                      color="link"
                      onClick={() => navigate('/forgot-password')}
                      className="text-center d-block"
                      style={{
                        transition: 'all 0.3s ease',
                        color: '#1e4d8c',
                        textDecoration: 'underline',
                        padding: 0,
                      }}
                    >
                      Forgot Password?
                    </CButton>
                  </CForm>
                </CCardBody>
              </CCard>

              {/* Event Calendar Card */}
              <CCard
                className="border-0 shadow-lg rounded-4 overflow-hidden card-hover-effect mt-4"
                style={{
                  transform: 'translateY(0)',
                  transition: 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
                  background: 'rgba(255, 255, 255, 0.95)',
                  backdropFilter: 'blur(10px)',
                }}
              >
                <CCardBody className="p-4">
                  <div className="d-flex align-items-center mb-3">
                    <div
                      className="rounded-circle me-3 p-2 d-flex align-items-center justify-content-center"
                      style={{
                        width: '40px',
                        height: '40px',
                        background: 'linear-gradient(45deg, #1e4d8c, #2986cc)',
                      }}
                    >
                      <i className="fas fa-calendar-alt text-white fs-5"></i>
                    </div>
                    <div className="d-flex align-items-center flex-grow-1">
                      <h5 className="fw-bold text-primary mb-0 me-2">Upcoming Events</h5>
                      {!loading.events && totalEvents > 0 && (
                        <CBadge color="primary" className="count-badge">
                          {totalEvents}
                        </CBadge>
                      )}
                    </div>
                  </div>

                  {loading.events ? (
                    renderLoadingSpinner()
                  ) : events.length === 0 ? (
                    <div className="text-center py-4 text-muted">
                      <i className="fas fa-calendar-times mb-3 fs-1"></i>
                      <p>No upcoming events</p>
                    </div>
                  ) : (
                    <>
                      <div
                        className="event-scroll"
                        style={{
                          maxHeight: '240px',
                          overflowY: 'auto',
                          paddingRight: '10px',
                        }}
                      >
                        {events.slice(0, visibleEvents).map((event, index) => (
                          <div
                            key={index}
                            className="event-item mb-3"
                            style={{
                              background: 'white',
                              borderLeft: '4px solid #1e4d8c',
                              borderRadius: '8px',
                              padding: '12px',
                              transition: 'transform 0.2s ease',
                              boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
                            }}
                          >
                            <div className="d-flex justify-content-between align-items-start">
                              <h6 className="fw-bold mb-1 text-primary">{event.activityName}</h6>
                            </div>
                            <div className="d-flex align-items-center mb-1">
                              <i className="far fa-calendar-alt text-secondary me-2"></i>
                              <small className="text-muted">
                                {formatDate(event.dateRange.startDate)}
                                {event.dateRange.startDate !== event.dateRange.endDate &&
                                  ` - ${formatDate(event.dateRange.endDate)}`}
                              </small>
                            </div>
                            <p
                              className="mb-0 text-dark"
                              style={{ fontSize: '0.85rem', lineHeight: '1.4' }}
                            >
                              {event.details.length > 100
                                ? `${event.details.substring(0, 100)}...`
                                : event.details}
                            </p>
                          </div>
                        ))}
                      </div>

                      {visibleEvents < totalEvents && (
                        <div className="text-center mt-3">
                          <CButton
                            color="light"
                            variant="ghost"
                            className="show-more-button w-100"
                            onClick={handleShowMoreEvents}
                          >
                            Show More ({visibleEvents}/{totalEvents})
                          </CButton>
                        </div>
                      )}
                    </>
                  )}
                </CCardBody>
              </CCard>
            </CCol>

            {/* Notifications Column */}
            <CCol md={6} lg={6} xl={6}>
              <CCard
                className="border-0 shadow-lg rounded-4 overflow-hidden card-hover-effect h-100"
                style={{
                  transform: 'translateY(0)',
                  transition: 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
                  background: 'rgba(255, 255, 255, 0.95)',
                  backdropFilter: 'blur(10px)',
                }}
              >
                <CCardBody className="p-4">
                  <div className="d-flex align-items-center mb-4">
                    <div className="notification-badge bg-primary text-white rounded-circle me-3 p-2">
                      <i className="fas fa-bell fs-4"></i>
                    </div>
                    <div className="d-flex align-items-center flex-grow-1">
                      <h4 className="fw-bold text-primary mb-0 me-2">Announcements</h4>
                      {!loading.notifications && totalNotifications > 0 && (
                        <CBadge color="danger" className="count-badge">
                          {totalNotifications}
                        </CBadge>
                      )}
                    </div>
                  </div>

                  {loading.notifications ? (
                    renderLoadingSpinner()
                  ) : notifications.length === 0 ? (
                    <div className="text-center py-5 text-muted">
                      <i className="fas fa-bullhorn mb-3 fs-1"></i>
                      <p>No announcements at this time</p>
                    </div>
                  ) : (
                    <>
                      <div
                        className="notification-scroll"
                        style={{
                          height: '400px', // Fixed height for better UX
                          overflowY: 'auto',
                          paddingRight: '10px',
                        }}
                      >
                        {notifications.slice(0, visibleNotifications).map((notification, index) => (
                          <div
                            key={index}
                            className="notification-item mb-3"
                            style={{
                              background: notification.priority
                                ? 'linear-gradient(to right, rgba(255,245,245,1), rgba(255,240,240,0.95))'
                                : 'white',
                              borderLeft: notification.priority
                                ? '4px solid #dc3545'
                                : '4px solid #1e4d8c',
                              borderRadius: '8px',
                              padding: '15px',
                              transition: 'transform 0.2s ease',
                              boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
                            }}
                          >
                            <div className="d-flex justify-content-between align-items-start">
                              <h6
                                className="fw-bold mb-2"
                                style={{ color: notification.priority ? '#dc3545' : '#1e4d8c' }}
                              >
                                {notification.title}
                                {notification.priority && (
                                  <CBadge
                                    color="danger"
                                    className="ms-2 py-1 px-2"
                                    shape="rounded-pill"
                                  >
                                    Important
                                  </CBadge>
                                )}
                              </h6>
                              {notification.timestamp && (
                                <small className="text-muted" style={{ fontSize: '0.75rem' }}>
                                  {new Date(notification.timestamp).toLocaleDateString('en-GB')}
                                </small>
                              )}
                            </div>
                            <p
                              className="mb-0 text-dark"
                              style={{ fontSize: '0.9rem', lineHeight: '1.5' }}
                            >
                              {notification.content}
                            </p>
                            {notification.dateFrom && (
                              <p className="mb-0 mt-2 text-dark" style={{ fontSize: '0.75rem' }}>
                                <strong>Date:</strong>{' '}
                                {new Date(notification.dateFrom).toLocaleDateString('en-GB')}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>

                      {visibleNotifications < totalNotifications && (
                        <div className="text-center mt-3">
                          <CButton
                            color="light"
                            variant="ghost"
                            className="show-more-button w-100"
                            onClick={handleShowMoreNotifications}
                          >
                            Show More ({visibleNotifications}/{totalNotifications})
                          </CButton>
                        </div>
                      )}
                    </>
                  )}
                </CCardBody>
              </CCard>
            </CCol>
          </CRow>
        </CContainer>
      </div>

      {institution && (
        <footer className="bg-dark text-white-50 py-4">
          <CContainer>
            <CRow className="justify-content-center">
              <CCol md={8} className="text-center">
                <div className="d-flex flex-wrap justify-content-center gap-4 mb-4">
                  <a
                    href={`tel:${institution.phone_number}`}
                    className="text-white text-decoration-none d-flex align-items-center gap-2 transition-all hover-lift"
                    style={{ transition: 'all 0.3s ease' }}
                  >
                    <CIcon icon={cilPhone} size="lg" className="text-primary" />
                    <span>{institution.phone_number}</span>
                  </a>
                  <a
                    href={`mailto:${institution.email}`}
                    className="text-white text-decoration-none d-flex align-items-center gap-2 transition-all hover-lift"
                    style={{ transition: 'all 0.3s ease' }}
                  >
                    <CIcon icon={cilAt} size="lg" className="text-primary" />
                    <span>{institution.email}</span>
                  </a>
                  <a
                    href={institution.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white text-decoration-none d-flex align-items-center gap-2 transition-all hover-lift"
                    style={{ transition: 'all 0.3s ease' }}
                  >
                    <CIcon icon={cilGlobeAlt} size="lg" className="text-primary" />
                    <span>{institution.website}</span>
                  </a>
                </div>
                {institution.help_desk && (
                  <div className="mt-3 pt-3 border-top border-secondary">
                    <p className="mb-0">
                      <strong className="text-white">Need Help?</strong>
                      <br />
                      <span className="text-primary">{institution.help_desk}</span>
                    </p>
                  </div>
                )}
                <p className="mt-4 mb-0 text-white-50 small">
                  {institution.welcome_page.full_address}
                </p>
              </CCol>
            </CRow>
          </CContainer>
        </footer>
      )}
    </div>
  )
}

export default Login
