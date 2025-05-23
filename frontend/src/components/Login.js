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
  CToast,
  CToastBody,
  CToaster,
  CToastHeader,
  CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilLockLocked, cilPhone, cilAt, cilGlobeAlt, cilCheck, cilX } from '@coreui/icons'

const Login = () => {
  const [mobileNumber, setMobileNumber] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [institution, setInstitution] = useState(null)
  const [notifications, setNotifications] = useState([])
  const [userRole, setUserRole] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [toasts, setToasts] = useState([])
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(false)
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
      try {
        const response = await axios.get('/api/institution')
        setInstitution(response.data)
      } catch (err) {
        console.error('Error fetching institution:', err)
      }
    }
    fetchInstitution()
  }, [])

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const response = await axios.get('/api/notifications/public/login')
        console.log('Fetched notifications:', response.data)

        const loginNotifications = response.data.filter(
          (notification) => !notification.is_deleted && !notification.is_disabled,
        )

        setNotifications(loginNotifications)
        if (loginNotifications.length > 0) {
          setDateFrom(loginNotifications[0].dateFrom)
        }
      } catch (err) {
        console.error('Error fetching notifications:', err)
      }
    }

    fetchNotifications()
  }, [])

  // Add this new useEffect for fetching events
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const response = await axios.get('/api/events')
        setEvents(response.data)
      } catch (err) {
        console.error('Error fetching events:', err)
      }
    }
    fetchEvents()
  }, [])

  // Replace the addToast function with this improved version
  const addToast = (message, options = {}) => {
    const {
      color = 'success',
      title = color === 'success' ? 'Success' : 'Error',
      icon = color === 'success' ? cilCheck : cilX,
      autohide = true,
      delay = 4000,
    } = options

    const id = new Date().getTime() + Math.random()
    setToasts((prevToasts) => [
      ...prevToasts,
      {
        id,
        message,
        title,
        color,
        icon,
        autohide,
        delay,
      },
    ])
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    localStorage.removeItem('intentionalLogout') // Clear the intentional logout flag

    if (userRole === 'guest') {
      localStorage.setItem('userRole', 'guest')
      localStorage.setItem('Guest', 'guest')
      login({
        token: null,
        mobileNumber: 'guest',
        role: 'guest',
      })
      addToast('Welcome Guest User! 👋', {
        title: 'Guest Access',
        color: 'info',
      })
      return
    }

    if (!mobileNumber || !password) {
      setError('Both mobile number and password are required.')
      addToast('Please fill in all required fields', {
        color: 'danger',
        title: 'Validation Error',
      })
      return
    }

    try {
      setLoading(true)
      const response = await axios.post('/api/login', {
        mobileNumber: mobileNumber.trim(),
        password: password,
      })

      // Update this section to match the backend response structure
      if (response.data.accessToken) {
        // Changed from token to accessToken
        localStorage.setItem('token', response.data.accessToken.trim()) // Changed from token to accessToken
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
        addToast(`Welcome back ${response.data.designation || ''}! 🎉`, {
          title: 'Login Successful',
          delay: 5000,
        })
        login({
          token: response.data.accessToken, // Changed from token to accessToken
          mobileNumber: response.data.mobileNumber,
          role: response.data.role,
        })
      } else {
        setError('Invalid login response')
        addToast('Login failed. Please try again', {
          color: 'danger',
          title: 'Authentication Error',
        })
      }
    } catch (err) {
      console.error('Login error:', err.response?.data || err)
      setError(err.response?.data?.message || 'An error occurred. Please check your credentials.')
      addToast(err.response?.data?.message || 'Login failed. Please check your credentials', {
        color: 'danger',
        title: 'Login Error',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-vh-100 d-flex flex-column bg-light">
      <CToaster placement="top-end">
        {toasts.map((toast) => (
          <CToast
            key={toast.id}
            visible={true}
            color={toast.color}
            className="text-white"
            autohide={toast.autohide}
            delay={toast.delay}
          >
            <CToastHeader closeButton>
              <CIcon icon={toast.icon} className="me-2" />
              <strong className="me-auto">{toast.title}</strong>
            </CToastHeader>
            <CToastBody>{toast.message}</CToastBody>
          </CToast>
        ))}
      </CToaster>

      {institution && (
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
          <CContainer>
            <div className="text-center position-relative">
              <div
                className="mb-3 d-inline-block rounded-circle bg-white shadow-lg"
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
                  src={institution.logo_path}
                  alt="Institution Logo"
                  style={{
                    width: '85px',
                    height: '85px',
                    objectFit: 'contain',
                    transition: 'transform 0.3s ease',
                    filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.15))',
                    animation: 'rotateLogo 30s linear infinite',
                  }}
                  onError={(e) => {
                    e.target.style.display = 'none'
                  }}
                />
              </div>
              <p
                className="mb-2 text-white-50 text-uppercase letter-spacing-2 small fw-bold"
                style={{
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
          </CContainer>
        </div>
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
            from {
              opacity: 0;
              transform: translateY(20px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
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
            transform: rotate(45deg);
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
            // Add to your existing style block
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
  background: rgba(255,255,255,0.8);
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
}
  // Add to your existing style block
.notification-scroll {
  scrollbar-width: thin;
  scrollbar-color: #e0e0e0 transparent;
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

.events-scroll::-webkit-scrollbar {
  height: 6px;
}

.events-scroll::-webkit-scrollbar-track {
  background: rgba(0,0,0,0.05);
  border-radius: 10px;
}

.events-scroll::-webkit-scrollbar-thumb {
  background: rgba(30,77,140,0.5);
  border-radius: 10px;
}

.events-scroll::-webkit-scrollbar-thumb:hover {
  background: rgba(30,77,140,0.7);
}

.event-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 25px rgba(41,134,204,0.15);
}

.date-badge {
  position: relative;
  overflow: hidden;
}

.date-badge::after {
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
  animation: shimmer 3s infinite;
}

@keyframes shimmer {
  0% { transform: translateX(-100%) rotate(45deg); }
  100% { transform: translateX(100%) rotate(45deg); }
}

      `}</style>

      <div className="flex-grow-1 d-flex align-items-center py-5">
        <CContainer className="position-relative">
          <CRow>
            <CCol md={8} lg={6} xl={5}>
              <CCard
                className="border-0 shadow-lg rounded-4 overflow-hidden card-hover-effect"
                style={{
                  transform: 'translateY(0)',
                  transition: 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
                  background: 'rgba(255, 255, 255, 0.95)',
                  backdropFilter: 'blur(10px)',
                }}
              >
                <CCardBody className="p-5">
                  <CForm onSubmit={handleLogin}>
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
                      <CInputGroupText className="border-0 text-primary">
                        <CIcon icon={cilPhone} style={{ transition: 'transform 0.3s ease' }} />
                      </CInputGroupText>
                      <CFormInput
                        placeholder="Mobile Number (91XXXXXXXXXX)"
                        autoComplete="tel"
                        value={mobileNumber}
                        onChange={(e) => setMobileNumber(e.target.value)}
                        className="py-3 border-0"
                        style={{
                          transition: 'all 0.3s ease',
                          boxShadow: 'none',
                        }}
                      />
                    </CInputGroup>

                    <CInputGroup className="mb-3 input-group-hover">
                      <CInputGroupText className="border-0 text-primary">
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

                    <div className="d-flex justify-content-end mb-4">
                      <CButton
                        color="link"
                        className="px-0 text-decoration-none"
                        onClick={() => navigate('/forgot-password')}
                      >
                        Forgot password?
                      </CButton>
                    </div>

                    <CButton
                      color="primary"
                      className="px-4 w-100 py-3 text-uppercase fw-bold mb-3 btn-gradient"
                      onClick={handleLogin}
                      style={{
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        background: 'linear-gradient(45deg, #1e4d8c, #2986cc)',
                        border: 'none',
                        position: 'relative',
                        overflow: 'hidden',
                      }}
                    >
                      {loading ? <CSpinner size="sm" /> : 'Sign In'}
                    </CButton>
                  </CForm>
                </CCardBody>
              </CCard>
            </CCol>

            {notifications.length > 0 && (
              <CCol md={8} lg={6} xl={7} className="ms-auto">
                <CCard
                  className="border-0 shadow-lg rounded-4 overflow-hidden card-hover-effect"
                  style={{
                    height: '100%',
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
                      <h4 className="fw-bold text-primary mb-0">Announcements</h4>
                    </div>

                    <div
                      className="notification-scroll"
                      style={{
                        maxHeight: '400px',
                        overflowY: 'auto',
                        paddingRight: '10px',
                      }}
                    >
                      {notifications.map((notification, index) => (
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
                          <p
                            className="mb-0 text-dark"
                            style={{ fontSize: '0.9rem', lineHeight: '1.5' }}
                          >
                            <strong>Date:</strong>{' '}
                            {new Date(notification.dateFrom).toLocaleDateString('en-GB')}
                          </p>
                        </div>
                      ))}
                    </div>
                  </CCardBody>
                </CCard>
              </CCol>
            )}
          </CRow>
        </CContainer>
      </div>

      {/* Add Events Section */}
      {events.length > 0 && (
        <div className="flex-grow-1 d-flex align-items-center py-5">
          <CContainer className="position-relative">
            <CRow>
              <CCol xs={12} className="mt-5">
                <div
                  className="events-section py-4 px-3"
                  style={{
                    background: 'rgba(255, 255, 255, 0.95)',
                    backdropFilter: 'blur(10px)',
                    borderRadius: '15px',
                    boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
                  }}
                >
                  <h3
                    className="text-center mb-4"
                    style={{
                      background: 'linear-gradient(45deg, #1e4d8c, #2986cc)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      animation: 'titleGlow 2s ease-in-out infinite',
                    }}
                  >
                    Upcoming Events
                  </h3>
                  <div className="events-container">
                    <div
                      className="events-scroll position-relative"
                      style={{
                        display: 'flex',
                        overflowX: 'auto',
                        gap: '20px',
                        padding: '10px 5px',
                        scrollBehavior: 'smooth',
                      }}
                    >
                      {events.map((event, index) => (
                        <div
                          key={index}
                          className="event-card"
                          style={{
                            minWidth: '300px',
                            background: 'white',
                            borderRadius: '12px',
                            padding: '20px',
                            boxShadow: '0 4px 15px rgba(0,0,0,0.05)',
                            transition: 'all 0.3s ease',
                            cursor: 'pointer',
                            border: '1px solid rgba(41, 134, 204, 0.1)',
                          }}
                        >
                          <div
                            className="date-badge mb-3"
                            style={{
                              background: 'linear-gradient(135deg, #1e4d8c, #2986cc)',
                              color: 'white',
                              padding: '8px 15px',
                              borderRadius: '8px',
                              display: 'inline-block',
                              fontSize: '0.9rem',
                              fontWeight: 'bold',
                            }}
                          >
                            {new Date(event.dateRange.startDate).toLocaleDateString('en-GB', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </div>
                          <h5
                            className="mb-2"
                            style={{
                              color: '#1e4d8c',
                              fontWeight: 'bold',
                            }}
                          >
                            {event.activityName}
                          </h5>
                          <p
                            className="mb-0"
                            style={{
                              color: '#666',
                              fontSize: '0.9rem',
                              lineHeight: '1.5',
                            }}
                          >
                            {event.details}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </CCol>
            </CRow>
          </CContainer>
        </div>
      )}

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
