import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../StudentContext'
import {
  CAvatar,
  CDropdown,
  CDropdownHeader,
  CDropdownItem,
  CDropdownMenu,
  CDropdownToggle,
  CFormInput,
  CFormLabel,
  CModalFooter,
  CButton,
  CModal,
  CModalHeader,
  CModalBody,
  CForm,
} from '@coreui/react'
import { cilLockLocked, cilSettings, cilUser } from '@coreui/icons'
import CIcon from '@coreui/icons-react'
import { toast } from 'react-toastify'
import axios from '../../utils'
import { StudentDetailsModal } from '../StudentSearch'

import avatar8 from './../../assets/images/avatars/8.jpg'

const AppHeaderDropdown = () => {
  const navigate = useNavigate()
  const { logout, authState } = useAuth()
  const [modal, setModal] = useState(false)
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [studentData, setStudentData] = useState(null)
  const [showProfile, setShowProfile] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const validatePassword = () => {
    if (!oldPassword.trim()) {
      toast.error('Current password is required')
      return false
    }
    if (newPassword.length < 6 || newPassword.length > 12) {
      toast.error('New password must be between 6 and 12 characters')
      return false
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match')
      return false
    }
    return true
  }

  const handleChangePassword = async () => {
    if (!validatePassword()) return

    try {
      setIsSubmitting(true)
      const token = localStorage.getItem('token')
      if (!token) {
        toast.error('Authentication token missing. Please login again.')
        logout()
        navigate('/login')
        return
      }

      const response = await axios.post(
        '/api/auth/change-password',
        {
          oldPassword,
          newPassword,
        },
        {
          headers: {
            'x-auth-token': token,
          },
        },
      )

      if (response.status === 200) {
        toast.success('Password changed successfully')
        setModal(false)
        setOldPassword('')
        setNewPassword('')
        setConfirmPassword('')

        setTimeout(() => {
          toast.info('Please login again with your new password')
          logout()
          navigate('/login')
        }, 2000)
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Error changing password'
      toast.error(errorMessage)
      if (error.response?.status === 401) {
        logout()
        navigate('/login')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const getUserRole = () => {
    return authState?.role || localStorage.getItem('userRole') || 'user'
  }

  const handleViewProfile = async () => {
    try {
      const token = localStorage.getItem('token')
      if (!token) {
        toast.error('Authentication token missing. Please login again.')
        logout()
        navigate('/login')
        return
      }

      const response = await axios.get('/api/attendance/me', {
        headers: {
          'x-auth-token': token,
        },
      })

      setStudentData(response.data)
      setShowProfile(true)
    } catch (error) {
      console.error('Error fetching profile:', error)
      toast.error('Failed to load profile data')
    }
  }

  return (
    <>
      <CDropdown variant="nav-item">
        <CDropdownToggle placement="bottom-end" className="py-0 pe-0" caret={false}>
          <CAvatar src={avatar8} size="md" />
        </CDropdownToggle>
        <CDropdownMenu className="pt-0" placement="bottom-end">
          <CDropdownHeader className="bg-body-secondary fw-semibold my-2">
            {getUserRole().charAt(0).toUpperCase() + getUserRole().slice(1)} Settings
          </CDropdownHeader>
          <CDropdownItem onClick={() => setModal(true)}>
            <CIcon icon={cilSettings} className="me-2" />
            Change Password
          </CDropdownItem>
          <CDropdownItem onClick={handleLogout}>
            <CIcon icon={cilLockLocked} className="me-2" />
            Logout
          </CDropdownItem>
          <CDropdownItem onClick={handleViewProfile}>
            <CIcon icon={cilUser} className="me-2" />
            Profile
          </CDropdownItem>
        </CDropdownMenu>
      </CDropdown>

      <CModal visible={modal} onClose={() => !isSubmitting && setModal(false)}>
        <CModalHeader closeButton>
          Change Password ({getUserRole().charAt(0).toUpperCase() + getUserRole().slice(1)})
        </CModalHeader>
        <CModalBody>
          <CForm>
            <div className="mb-3">
              <CFormLabel htmlFor="oldPassword">Current Password</CFormLabel>
              <CFormInput
                type="password"
                id="oldPassword"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                disabled={isSubmitting}
                required
              />
            </div>
            <div className="mb-3">
              <CFormLabel htmlFor="newPassword">New Password</CFormLabel>
              <CFormInput
                type="password"
                id="newPassword"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={isSubmitting}
                required
              />
              <small className="text-muted">Password must be 6-12 characters long</small>
            </div>
            <div className="mb-3">
              <CFormLabel htmlFor="confirmPassword">Confirm New Password</CFormLabel>
              <CFormInput
                type="password"
                id="confirmPassword"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={isSubmitting}
                required
              />
            </div>
          </CForm>
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setModal(false)} disabled={isSubmitting}>
            Cancel
          </CButton>
          <CButton color="primary" onClick={handleChangePassword} disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <span
                  className="spinner-border spinner-border-sm me-1"
                  role="status"
                  aria-hidden="true"
                ></span>
                Changing Password...
              </>
            ) : (
              'Change Password'
            )}
          </CButton>
        </CModalFooter>
      </CModal>

      {showProfile && studentData && (
        <StudentDetailsModal student={studentData} onClose={() => setShowProfile(false)} />
      )}
    </>
  )
}

export default AppHeaderDropdown
