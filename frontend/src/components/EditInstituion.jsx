import React, { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CCard,
  CCardBody,
  CCol,
  CCardHeader,
  CRow,
  CForm,
  CFormInput,
  CFormLabel,
  CButton,
  CContainer,
  CFormCheck,
  CCollapse,
  CImage,
} from '@coreui/react'
import axios from 'axios'
import { toast } from 'react-toastify'

const EditInstitution = () => {
  const navigate = useNavigate()
  const [institution, setInstitution] = useState({
    college_name: '',
    college_abbr: '',
    college_address: '',
    college_code: '',
    society_name: '',
    email: '',
    website: '',
    phone_number: '',
    help_desk: '',
    logo_path: '/assets/custom/logo.jpg',
    marks_statement: {
      college_name: '',
      society_name: '',
      full_address: '',
      short_address: '',
    },
    hall_ticket: {
      college_name: '',
      society_name: '',
      full_address: '',
      short_address: '',
    },
    welcome_page: {
      college_name: '',
      society_name: '',
      full_address: '',
      short_address: '',
    },
  })
  const [visibleSections, setVisibleSections] = useState({
    marks_statement: false,
    hall_ticket: false,
    welcome_page: false,
  })
  const [sectionAutoFill, setSectionAutoFill] = useState({
    marks_statement: false,
    hall_ticket: false,
    welcome_page: false,
  })
  const [logoPreview, setLogoPreview] = useState(null)
  const fileInputRef = useRef()
  const [isNewInstitution, setIsNewInstitution] = useState(false)

  useEffect(() => {
    fetchInstitutionDetails()
  }, [])

  const handleAuthError = (error) => {
    if (error.response?.data?.shouldLogout || error.response?.status === 401) {
      localStorage.removeItem('token')
      navigate('/login')
      return true
    }
    return false
  }

  const fetchInstitutionDetails = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get('/api/institution', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (response.data) {
        setInstitution(response.data)
        setIsNewInstitution(false)
      }
    } catch (error) {
      if (error.response?.status === 404) {
        setIsNewInstitution(true)
        toast.info('No institution details found. Create new institution.')
      } else if (!handleAuthError(error)) {
        toast.error('Error fetching institution details: ' + error.message)
      }
    }
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setInstitution((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSectionChange = (section, field, value) => {
    setInstitution((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value,
      },
    }))
  }

  const handleAutoFill = (e) => {
    const { checked } = e.target
    setAutoFill(checked)
    if (checked) {
      const sectionData = {
        college_name: institution.college_name,
        society_name: institution.society_name,
        full_address: institution.college_address,
        short_address: institution.college_address,
      }
      setInstitution((prev) => ({
        ...prev,
        marks_statement: sectionData,
        hall_ticket: sectionData,
        welcome_page: sectionData,
      }))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const token = localStorage.getItem('token')
      const method = isNewInstitution ? 'post' : 'put'
      const response = await axios[method]('/api/institution', institution, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (response.data) {
        setIsNewInstitution(false)
        setInstitution(response.data)
        toast.success(
          `Institution details ${isNewInstitution ? 'created' : 'updated'} successfully`,
        )
      }
    } catch (error) {
      if (!handleAuthError(error)) {
        const message = error.response?.data?.message || error.message
        const fields = error.response?.data?.fields
        if (fields) {
          toast.error(`Missing required fields: ${fields.join(', ')}`)
        } else {
          toast.error(
            `Error ${isNewInstitution ? 'creating' : 'updating'} institution details: ` + message,
          )
        }
      }
    }
  }

  const toggleSection = (section) => {
    setVisibleSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }))
  }

  const handleAutoFillSection = (section) => {
    setSectionAutoFill((prev) => ({
      ...prev,
      [section]: !prev[section],
    }))

    if (!sectionAutoFill[section]) {
      const sectionData = {
        college_name: institution.college_name,
        society_name: institution.society_name,
        full_address: institution.college_address,
        short_address: institution.college_address,
      }
      setInstitution((prev) => ({
        ...prev,
        [section]: sectionData,
      }))
    }
  }

  const handleLogoChange = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file')
      return
    }

    const reader = new FileReader()
    reader.onload = () => setLogoPreview(reader.result)
    reader.readAsDataURL(file)

    const formData = new FormData()
    formData.append('logo', file)

    try {
      const token = localStorage.getItem('token')
      const response = await axios.post('/api/institution/upload-logo', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`,
        },
      })

      setInstitution((prev) => ({
        ...prev,
        logo_path: response.data.logo_path,
      }))
      toast.success('Logo uploaded successfully')
    } catch (error) {
      if (!handleAuthError(error)) {
        toast.error('Error uploading logo: ' + (error.response?.data?.message || error.message))
      }
    }
  }

  const renderSection = (sectionName, sectionData, title) => (
    <CCard className="mb-4">
      <CCardHeader className="d-flex justify-content-between align-items-center">
        <h5 className="m-0">{title}</h5>
        <div className="d-flex align-items-center gap-3">
          <CFormCheck
            id={`autoFill-${sectionName}`}
            label="Same as above"
            checked={sectionAutoFill[sectionName]}
            onChange={() => handleAutoFillSection(sectionName)}
          />
          <CButton color="primary" variant="outline" onClick={() => toggleSection(sectionName)}>
            {visibleSections[sectionName] ? 'Hide' : 'Show'} {title}
          </CButton>
        </div>
      </CCardHeader>
      <CCollapse visible={visibleSections[sectionName]}>
        <CCardBody>
          <CRow>
            <CCol md={6}>
              <div className="mb-3">
                <CFormLabel>College Name</CFormLabel>
                <CFormInput
                  type="text"
                  value={sectionData.college_name}
                  onChange={(e) => handleSectionChange(sectionName, 'college_name', e.target.value)}
                  required
                  disabled={sectionAutoFill[sectionName]}
                />
              </div>
              <div className="mb-3">
                <CFormLabel>Society Name</CFormLabel>
                <CFormInput
                  type="text"
                  value={sectionData.society_name}
                  onChange={(e) => handleSectionChange(sectionName, 'society_name', e.target.value)}
                  required
                  disabled={sectionAutoFill[sectionName]}
                />
              </div>
            </CCol>
            <CCol md={6}>
              <div className="mb-3">
                <CFormLabel>Full Address</CFormLabel>
                <CFormInput
                  type="text"
                  value={sectionData.full_address}
                  onChange={(e) => handleSectionChange(sectionName, 'full_address', e.target.value)}
                  required
                  disabled={sectionAutoFill[sectionName]}
                />
              </div>
              <div className="mb-3">
                <CFormLabel>Short Address</CFormLabel>
                <CFormInput
                  type="text"
                  value={sectionData.short_address}
                  onChange={(e) =>
                    handleSectionChange(sectionName, 'short_address', e.target.value)
                  }
                  required
                  disabled={sectionAutoFill[sectionName]}
                />
              </div>
            </CCol>
          </CRow>
        </CCardBody>
      </CCollapse>
    </CCard>
  )

  return (
    <CContainer>
      <CForm onSubmit={handleSubmit}>
        <CCard className="mb-4">
          <CCardHeader>
            <h4 className="m-0">{isNewInstitution ? 'Create' : 'Edit'} Institution Details</h4>
          </CCardHeader>
          <CCardBody>
            <CRow>
              <CCol md={12} className="mb-4">
                <div className="d-flex align-items-center gap-4">
                  <div>
                    <CImage
                      src={logoPreview || institution.logo_path}
                      style={{ width: '3cm', height: '3cm', objectFit: 'contain' }}
                      className="border rounded"
                    />
                  </div>
                  <div>
                    <input
                      type="file"
                      ref={fileInputRef}
                      style={{ display: 'none' }}
                      onChange={handleLogoChange}
                      accept="image/*"
                    />
                    <CButton color="primary" onClick={() => fileInputRef.current.click()}>
                      Upload New Logo
                    </CButton>
                    <div className="small text-muted mt-2">Recommended size: 3cm x 3cm</div>
                  </div>
                </div>
              </CCol>

              <CCol md={6}>
                <div className="mb-3">
                  <CFormLabel>College Name</CFormLabel>
                  <CFormInput
                    type="text"
                    name="college_name"
                    value={institution.college_name}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="mb-3">
                  <CFormLabel>College Abbreviation</CFormLabel>
                  <CFormInput
                    type="text"
                    name="college_abbr"
                    value={institution.college_abbr}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="mb-3">
                  <CFormLabel>College Code</CFormLabel>
                  <CFormInput
                    type="text"
                    name="college_code"
                    value={institution.college_code}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="mb-3">
                  <CFormLabel>Email</CFormLabel>
                  <CFormInput
                    type="email"
                    name="email"
                    value={institution.email}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </CCol>
              <CCol md={6}>
                <div className="mb-3">
                  <CFormLabel>Phone Number</CFormLabel>
                  <CFormInput
                    type="tel"
                    name="phone_number"
                    value={institution.phone_number}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="mb-3">
                  <CFormLabel>College Address</CFormLabel>
                  <CFormInput
                    type="text"
                    name="college_address"
                    value={institution.college_address}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="mb-3">
                  <CFormLabel>Society Name</CFormLabel>
                  <CFormInput
                    type="text"
                    name="society_name"
                    value={institution.society_name}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="mb-3">
                  <CFormLabel>Website</CFormLabel>
                  <CFormInput
                    type="url"
                    name="website"
                    value={institution.website}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="mb-3">
                  <CFormLabel>Help Desk</CFormLabel>
                  <CFormInput
                    type="text"
                    name="help_desk"
                    value={institution.help_desk}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </CCol>
            </CRow>
          </CCardBody>
        </CCard>

        <div className="mt-4">
          {renderSection('marks_statement', institution.marks_statement, 'Marks Statement Details')}
          {renderSection('hall_ticket', institution.hall_ticket, 'Hall Ticket Details')}
          {renderSection('welcome_page', institution.welcome_page, 'Welcome Page Details')}
        </div>

        <div className="d-flex justify-content-end mt-4">
          <CButton type="submit" color="primary" size="lg">
            {isNewInstitution ? 'Create Institution' : 'Save All Changes'}
          </CButton>
        </div>
      </CForm>
    </CContainer>
  )
}

export default EditInstitution
