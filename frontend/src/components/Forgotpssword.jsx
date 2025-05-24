import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from '../utils' // Fix the import path
import {
  CButton,
  CCard,
  CCardBody,
  CCol,
  CContainer,
  CForm,
  CFormInput,
  CFormLabel,
  CRow,
  CSpinner,
  CModal,
  CModalHeader,
  CModalTitle,
  CModalBody,
  CModalFooter,
  CInputGroup,
  CInputGroupText,
} from '@coreui/react'
import { toast } from 'react-toastify'
import CIcon from '@coreui/icons-react'
import { cilAt, cilGlobeAlt, cilPhone, cilLockLocked, cilUser } from '@coreui/icons'

const ForgotPassword = () => {
  const navigate = useNavigate()
  const [mobileNumber, setMobileNumber] = useState('')
  const [dob, setDob] = useState('')
  const [otp, setOtp] = useState('')
  const [showOtpField, setShowOtpField] = useState(false)
  const [showPasswordFields, setShowPasswordFields] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showConfirmModal, setShowConfirmModal] = useState(false)
  const [loading, setLoading] = useState(false)

  const [institution, setInstitution] = useState(null)
  const [loadingInstitution, setLoadingInstitution] = useState(true)

  useEffect(() => {
    const fetchInstitution = async () => {
      console.log('Starting to fetch institution data')
      setLoadingInstitution(true)
      try {
        console.log('Making API request to /api/institution')
        const response = await axios.get('/api/institution')
        console.log('Institution API response:', response.data)
        setInstitution(response.data)
      } catch (err) {
        console.error('Error fetching institution:', err)
        console.error('Error details:', {
          message: err.message,
          response: err.response?.data,
          status: err.response?.status,
          stack: err.stack,
        })
      } finally {
        console.log('Institution loading state:', {
          data: institution,
          loading: loadingInstitution,
          timestamp: new Date().toISOString(),
        })
        setLoadingInstitution(false)
      }
    }
    fetchInstitution()
  }, [])

  const handleVerifyDetails = async (e) => {
    e.preventDefault()
    setLoading(true)

    try {
      if (!/^91[0-9]{10}$/.test(mobileNumber.trim())) {
        toast.error('Mobile number must start with 91 followed by 10 digits')
        setLoading(false)
        return
      }

      const response = await axios.post('/api/forgot-password/verify', {
        mobileNumber: mobileNumber.trim(),
        dob: dob,
      })

      if (response.data.success) {
        toast.success('OTP sent successfully')
        setShowOtpField(true)
        if (process.env.NODE_ENV === 'development' && response.data.otp) {
          console.info('Development OTP:', response.data.otp)
        }
      } else {
        toast.error(response.data.message || 'Failed to send OTP')
      }
    } catch (error) {
      console.error('Error sending OTP:', error)
      const errorMsg = error.response?.data?.message
        || error.response?.data?.error
        || error.message
        || 'Failed to send OTP'
      toast.error(errorMsg)
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOTP = async (e) => {
    e.preventDefault()
    setLoading(true)
    if (!/^\d{6}$/.test(otp)) {
      toast.error('OTP must be 6 digits')
      setLoading(false)
      return
    }

    try {
      const response = await axios.post('/api/forgot-password/verify-otp', {
        mobileNumber: mobileNumber.trim(),
        otp: otp.trim(),
      })

      if (response.data.success) {
        toast.success('OTP verified successfully')
        setShowPasswordFields(true)
      } else {
        toast.error(response.data.message || 'OTP verification failed')
        setOtp('')
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || 'Invalid OTP'
      console.error('OTP verification error:', error)
      toast.error(errorMsg)
      setOtp('')
    } finally {
      setLoading(false)
    }
  }

  const handleResetPassword = (e) => {
    e.preventDefault()

    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match')
      return
    }

    if (newPassword.length < 6 || newPassword.length > 12) {
      toast.error('Password must be between 6 and 12 characters')
      return
    }

    setShowConfirmModal(true)
  }

  const confirmPasswordReset = async () => {
    try {
      setLoading(true)
      setShowConfirmModal(false)

      const response = await axios.post('/api/forgot-password/reset', {
        mobileNumber: mobileNumber.trim(),
        otp: otp.trim(),
        newPassword
      })

      if (response.data.success) {
        toast.success('Password reset successfully')
        setTimeout(() => navigate('/login'), 1500)
      } else {
        toast.error(response.data.message || 'Failed to reset password')
        if (response.data.message.includes('OTP')) {
          setOtp('')
          setShowPasswordFields(false)
          setShowOtpField(true)
        }
      }
    } catch (error) {
      console.error('Password reset error:', error)
      const errorMsg = error.response?.data?.message || 'Failed to reset password'
      toast.error(errorMsg)

      if (error.response?.status === 400) {
        setOtp('')
        setShowPasswordFields(false)
        setShowOtpField(true)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      if (!showOtpField) {
        await handleVerifyDetails(e)
      } else if (showOtpField && !showPasswordFields) {
        await handleVerifyOTP(e)
      } else if (showPasswordFields) {
        handleResetPassword(e)
      }
    } catch (error) {
      console.error('Form submission error:', error)
      toast.error('An error occurred. Please try again.')
    }
  }

  const renderStepForm = () => {
    const formProps = {
      className: 'p-5',
      style: {
        transform: 'translateY(0)',
        background: 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(10px)',
      },
    }

    return (
      <CCard className="border-0 shadow-lg rounded-4 overflow-hidden card-hover-effect">
        <CCardBody {...formProps}>
          <h3
            className="text-center mb-4 fw-bold"
            style={{
              background: 'linear-gradient(45deg, #1e4d8c, #2986cc)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              animation: 'titleGlow 2s ease-in-out infinite',
            }}
          >
            Reset Password
          </h3>

          <CForm onSubmit={handleSubmit}>
            <CInputGroup className="mb-4 input-group-hover">
              <CInputGroupText className="border-0 text-primary">
                <CIcon icon={cilPhone} style={{ transition: 'transform 0.3s ease' }} />
              </CInputGroupText>
              <CFormInput
                type="text"
                placeholder="Mobile Number (91XXXXXXXXXX)"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                className="py-3 border-0"
                style={{ transition: 'all 0.3s ease', boxShadow: 'none' }}
                required
                disabled={showOtpField}
              />
            </CInputGroup>

            <CInputGroup className="mb-4 input-group-hover">
              <CInputGroupText className="border-0 text-primary">
                <CIcon icon={cilUser} style={{ transition: 'transform 0.3s ease' }} />
              </CInputGroupText>
              <CFormInput
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="py-3 border-0"
                style={{ transition: 'all 0.3s ease', boxShadow: 'none' }}
                required
                disabled={showOtpField}
              />
            </CInputGroup>

            {showOtpField && (
              <CInputGroup className="mb-4 input-group-hover">
                <CInputGroupText className="border-0 text-primary">
                  <CIcon icon={cilLockLocked} style={{ transition: 'transform 0.3s ease' }} />
                </CInputGroupText>
                <CFormInput
                  type="text"
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="py-3 border-0"
                  style={{ transition: 'all 0.3s ease', boxShadow: 'none' }}
                  required
                />
              </CInputGroup>
            )}

            {showPasswordFields && (
              <>
                <CInputGroup className="mb-4 input-group-hover">
                  <CInputGroupText className="border-0 text-primary">
                    <CIcon icon={cilLockLocked} style={{ transition: 'transform 0.3s ease' }} />
                  </CInputGroupText>
                  <CFormInput
                    type="password"
                    placeholder="New Password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="py-3 border-0"
                    style={{ transition: 'all 0.3s ease', boxShadow: 'none' }}
                    minLength={6}
                    maxLength={12}
                    required
                  />
                </CInputGroup>

                <CInputGroup className="mb-4 input-group-hover">
                  <CInputGroupText className="border-0 text-primary">
                    <CIcon icon={cilLockLocked} style={{ transition: 'transform 0.3s ease' }} />
                  </CInputGroupText>
                  <CFormInput
                    type="password"
                    placeholder="Confirm Password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="py-3 border-0"
                    style={{ transition: 'all 0.3s ease', boxShadow: 'none' }}
                    required
                  />
                </CInputGroup>
                <small className="d-block text-muted mb-4">
                  Password must be 6-12 characters long
                </small>
              </>
            )}

            <div className="d-flex justify-content-between gap-3">
              <CButton
                color="secondary"
                onClick={() => navigate('/login')}
                className="px-4 py-3 w-50"
              >
                Back to Login
              </CButton>
              <CButton
                type="submit"
                color="primary"
                disabled={loading}
                className="px-4 py-3 w-50 btn-gradient"
              >
                {loading ? (
                  <CSpinner size="sm" />
                ) : showPasswordFields ? (
                  'Reset Password'
                ) : showOtpField ? (
                  'Verify OTP'
                ) : (
                  'Send OTP'
                )}
              </CButton>
            </div>
          </CForm>
        </CCardBody>
      </CCard>
    )
  }

  const renderLoadingSpinner = () => (
    <div className="d-flex justify-content-center align-items-center p-4">
      <CSpinner color="primary" />
    </div>
  )

  const renderConfirmModal = () => (
    <CModal
      visible={showConfirmModal}
      onClose={() => setShowConfirmModal(false)}
      alignment="center"
    >
      <CModalHeader closeButton>
        <CModalTitle>Confirm Password Reset</CModalTitle>
      </CModalHeader>
      <CModalBody>
        <p>Are you sure you want to reset your password?</p>
        <p className="text-muted small mb-0">This action cannot be undone.</p>
      </CModalBody>
      <CModalFooter>
        <CButton color="secondary" onClick={() => setShowConfirmModal(false)}>
          Cancel
        </CButton>
        <CButton color="primary" onClick={confirmPasswordReset} disabled={loading}>
          {loading ? <CSpinner size="sm" /> : 'Confirm Reset'}
        </CButton>
      </CModalFooter>
    </CModal>
  )

  const renderInstitutionHeader = () => {
    if (loadingInstitution) {
      return renderLoadingSpinner()
    }

    if (!institution) {
      return null
    }

    return (
      <div className="text-center mb-4">
        <div className="d-flex justify-content-center align-items-center mb-3">
          {institution.logo_path && (
            <img
              src={institution.logo_path}
              alt="Institution Logo"
              style={{ height: '80px', marginRight: '10px' }}
            />
          )}
          <div>
            <h2 className="mb-1">{institution.college_name}</h2>
            <p className="mb-1 text-muted">{institution.society_name}</p>
            <small className="text-muted">{institution.college_address}</small>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-vh-100 d-flex flex-column">
      {loadingInstitution ? (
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
                  src={institution.logo_path}
                  alt="Primary Logo"
                  style={{
                    width: '85px',
                    height: '85px',
                    objectFit: 'contain',
                    transition: 'transform 0.3s ease',
                    filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.15))',
                    animation: 'rotateLogo 30s linear infinite',
                    transformStyle: 'preserve-3d',
                    backfaceVisibility: 'hidden',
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
                  {institution.welcome_page?.society_name}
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
                  {institution.welcome_page?.college_name}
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
                  src={institution.secondary_logo_path}
                  alt="Secondary Logo"
                  style={{
                    width: '85px',
                    height: '85px',
                    objectFit: 'contain',
                    transition: 'transform 0.3s ease',
                    filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.15))',
                    animation: 'rotateLogo 30s linear infinite reverse',
                    transformStyle: 'preserve-3d',
                    backfaceVisibility: 'hidden',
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

      <div className="flex-grow-1 d-flex align-items-center py-5">
        <CContainer>
          <CRow className="justify-content-center">
            <CCol md={6}>{renderStepForm()}</CCol>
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

      {renderConfirmModal()}

      <style>
        {`
          .logo-container {
            perspective: 1000px;
          }

          .logo-circle {
            width: 140px;
            height: 140px;
            padding: 25px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%);
            border-radius: 50%;
            border: 5px solid rgba(255,255,255,0.3);
            box-shadow: 0 15px 35px rgba(0,0,0,0.2), inset 0 0 25px rgba(0,0,0,0.1);
            position: relative;
            animation: floatEffect 3s ease-in-out infinite;
            transform-style: preserve-3d;
          }

          .logo-image {
            width: 85px;
            height: 85px;
            object-fit: contain;
            filter: drop-shadow(0 3px 6px rgba(0,0,0,0.15));
            animation: rotateLogo 30s linear infinite;
          }

          .reverse-rotation {
            animation: rotateLogo 30s linear infinite reverse;
          }

          .shine-effect {
            position: absolute;
            top: -50%;
            left: -50%;
            width: 200%;
            height: 200%;
            background: linear-gradient(
              45deg,
              rgba(255,255,255,0) 0%,
              rgba(255,255,255,0.5) 50%,
              rgba(255,255,255,0) 100%
            );
            transform: rotate(45deg);
            animation: shine 3s infinite;
          }

          .institution-details {
            text-align: center;
            max-width: 500px;
          }

          .society-name {
            font-size: 0.9rem;
            text-transform: uppercase;
            letter-spacing: 2px;
            margin: 0;
            opacity: 0;
            animation: fadeInUp 0.5s ease-out 0.3s forwards;
            color: rgba(255,255,255,0.8);
          }

          .college-name {
            font-size: 2rem;
            font-weight: bold;
            margin: 0.5rem 0;
            opacity: 0;
            animation: fadeInUp 0.5s ease-out 0.5s forwards;
            color: white;
            text-shadow: 0 2px 4px rgba(0,0,0,0.2);
          }

          .address {
            font-size: 0.8rem;
            opacity: 0;
            animation: fadeInUp 0.5s ease-out 0.7s forwards;
            color: rgba(255,255,255,0.7);
          }

          @keyframes floatEffect {
            0%, 100% { transform: translateY(0) rotateX(0); }
            50% { transform: translateY(-10px) rotateX(5deg); }
          }

          @keyframes rotateLogo {
            0% { transform: perspective(1000px) rotateY(0deg); }
            100% { transform: perspective(1000px) rotateY(360deg); }
          }

          @keyframes shine {
            0% { transform: translateX(-100%) rotate(45deg); }
            100% { transform: translateX(100%) rotate(45deg); }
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

          @keyframes gradientShift {
            0% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
          }

          .input-group-hover:hover .text-primary {
            transform: scale(1.1);
          }

          .input-group-hover:focus-within .text-primary {
            transform: scale(1.1);
            color: #1e4d8c !important;
          }

          .btn-gradient {
            background: linear-gradient(45deg, #1e4d8c, #2986cc) !important;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
          }

          .btn-gradient:hover {
            transform: translateY(-2px) !important;
            box-shadow: 0 5px 15px rgba(41, 134, 204, 0.4) !important;
          }

          .card-hover-effect {
            transition: all 0.3s ease !important;
          }

          .card-hover-effect:hover {
            transform: translateY(-5px) !important;
          }
        `}
      </style>
    </div>
  )
}

export default ForgotPassword
