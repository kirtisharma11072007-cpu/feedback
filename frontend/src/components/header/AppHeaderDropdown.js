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
import axios from '../../utils'

import avatar8 from './../../assets/images/avatars/8.jpg'

const AppHeaderDropdown = () => {
  const navigate = useNavigate()
  const { logout } = useAuth()
  const [modal, setModal] = useState(false)
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const validatePassword = () => {
    if (newPassword.length < 6 || newPassword.length > 12) {
      setError('Password must be between 6 and 12 characters')
      return false
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match')
      return false
    }
    return true
  }

  const handleChangePassword = async () => {
    try {
      setModal(false)
      setOldPassword('')
      setNewPassword('')
      setError('')
      setSuccess('')

      if (!validatePassword()) {
        return
      }
      const token = localStorage.getItem('token')
      if (!token) {
        setError('Please login again')
        return
      }

      const response = await axios.post(
        '/admin/change-password',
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
      if (response.data.message) {
        setSuccess('Password changed successfully')
        setModal(false)
        setOldPassword('')
        setNewPassword('')
        setConfirmPassword('')
      }
    } catch (error) {
      setError(error.response?.data?.message || 'Error changing password')
    }
  }

  return (
    <CDropdown variant="nav-item">
      <CDropdownToggle placement="bottom-end" className="py-0 pe-0" caret={false}>
        <CAvatar src={avatar8} size="md" />
      </CDropdownToggle>
      <CDropdownMenu className="pt-0" placement="bottom-end">
        <CDropdownHeader className="bg-body-secondary fw-semibold my-2">Settings</CDropdownHeader>
        <CDropdownItem href="#">
          <CIcon icon={cilUser} className="me-2" />
          Profile
        </CDropdownItem>
        <CDropdownItem href="#">
          <CIcon icon={cilSettings} className="me-2" />
          Settings
        </CDropdownItem>
        <CDropdownItem onClick={() => setModal(true)}>
          <CIcon icon={cilSettings} className="me-2" />
          Change Password
        </CDropdownItem>
        <CDropdownItem onClick={handleLogout}>
          <CIcon icon={cilLockLocked} className="me-2" />
          Logout
        </CDropdownItem>
        <CModal visible={modal} onClose={() => setModal(false)}>
          <CModalHeader closeButton>Change Password</CModalHeader>
          <CModalBody>
            <CForm>
              {error && <div className="alert alert-danger">{error}</div>}
              {success && <div className="alert alert-success">{success}</div>}
              <div className="mb-3">
                <CFormLabel htmlFor="oldPassword">Current Password</CFormLabel>
                <CFormInput
                  type="password"
                  id="oldPassword"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                />
              </div>
              <div className="mb-3">
                <CFormLabel htmlFor="newPassword">New Password</CFormLabel>
                <CFormInput
                  type="password"
                  id="newPassword"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <div className="mb-3">
                <CFormLabel htmlFor="confirmPassword">Confirm Password</CFormLabel>
                <CFormInput
                  type="password"
                  id="confirmPassword"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </CForm>
          </CModalBody>
          <CModalFooter>
            <CButton color="secondary" onClick={() => setModal(false)}>
              Cancel
            </CButton>
            <CButton color="primary" onClick={handleChangePassword}>
              Change Password
            </CButton>
          </CModalFooter>
        </CModal>
      </CDropdownMenu>
    </CDropdown>
  )
}

export default AppHeaderDropdown
