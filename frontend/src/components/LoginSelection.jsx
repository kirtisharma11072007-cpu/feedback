import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from '../utils'
import { CCard, CCardBody, CContainer, CButton, CSpinner, CAlert } from '@coreui/react'
import { useAuth } from './StudentContext'

const LoginSelection = () => {
  const navigate = useNavigate()
  const [institution, setInstitution] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const { isAuthenticated } = useAuth()

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true })
      return
    }

    const fetchInstitutionDetails = async () => {
      try {
        const response = await axios.get('/api/institution')
        setInstitution(response.data)
      } catch (error) {
        setError('Failed to load institution details')
        console.error('Error:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchInstitutionDetails()
  }, [navigate, isAuthenticated])

  const handleGuestLogin = () => {
    navigate('/student-form')
  }

  const handleAdminLogin = () => {
    navigate('/login')
  }

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-100">
        <CSpinner color="primary" />
      </div>
    )
  }

  if (error) {
    return (
      <CContainer className="d-flex justify-content-center align-items-center min-vh-100">
        <CAlert color="danger">{error}</CAlert>
      </CContainer>
    )
  }

  return (
    <div className="min-vh-100 d-flex align-items-center bg-light">
      <CContainer>
        <div className="row justify-content-center">
          <div className="col-md-8 col-lg-6">
            <CCard className="border-0 shadow-sm">
              {institution && (
                <div className="text-center p-4 bg-primary text-white">
                  <h1 className="display-6 mb-2">{institution.college_name}</h1>
                  <p className="mb-1">{institution.college_abbr}</p>
                  <small>{institution.college_address}</small>
                </div>
              )}
              <CCardBody className="p-4">
                <h2 className="text-center mb-4">Student Feedback System</h2>
                <div className="d-grid gap-3">
                  <CButton color="primary" size="lg" onClick={handleGuestLogin}>
                    Continue as Student
                  </CButton>
                  <CButton color="light" size="lg" onClick={handleAdminLogin}>
                    Login as Admin
                  </CButton>
                </div>
              </CCardBody>
            </CCard>
          </div>
        </div>
      </CContainer>
    </div>
  )
}

export default LoginSelection
