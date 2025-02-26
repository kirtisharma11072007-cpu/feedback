import React, { useState, useEffect } from 'react'
import axios from 'axios'
import {
  CCard,
  CCardBody,
  CCardHeader,
  CForm,
  CFormInput,
  CFormLabel,
  CButton,
  CSpinner,
  CFormText,
  CFormTextarea,
  CFormSelect,
  CTable,
  CTableHead,
  CTableBody,
  CTableHeaderCell,
  CTableDataCell,
  CTableRow,
  CModal,
  CModalHeader,
  CModalBody,
  CModalFooter,
} from '@coreui/react'
import { toast } from 'react-toastify'
import Select from 'react-select'

const CreateFacultyAdmin = () => {
  const [isLoading, setIsLoading] = useState(false)
  const [formErrors, setFormErrors] = useState({})
  const [designationOptions, setDesignationOptions] = useState([])
  const [facultyList, setFacultyList] = useState([])
  const [viewModal, setViewModal] = useState({ show: false, faculty: null })
  const [editModal, setEditModal] = useState({ show: false, faculty: null })
  const [deleteModal, setDeleteModal] = useState({ show: false, facultyId: null })
  const [formData, setFormData] = useState({
    firstName: '',
    surName: '',
    fullName: '',
    dob: '',
    gender: '',
    age: '',
    motherTongue: '',
    bloodGroup: '',
    nationality: 'indian',
    religion: '',
    caste: '',
    category: '',
    aadharNumber: '',
    panNumber: '',
    mobileNumber: '',
    alternateNumbers: [],
    alternateEmails: [],
    smsNumbers: [],
    permanentAddress: '',
    temporaryAddress: '',
    email: '',
    designation_id: '',
    department: '',
    password: '',
  })

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token')?.trim()
    if (!token) {
      toast.error('Authentication token missing. Please login again.')
      return null
    }
    return {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`,
        'Content-Type': 'application/json',
      },
    }
  }

  const categories = [
    { value: 'General', label: 'General' },
    { value: 'OBC', label: 'OBC' },
    { value: 'SC', label: 'SC' },
    { value: 'ST', label: 'ST' },
    { value: 'I A', label: 'I A' },
    { value: 'I B', label: 'I B' },
    { value: 'II A', label: 'II A' },
    { value: 'II B', label: 'II B' },
    { value: 'III A', label: 'III A' },
    { value: 'III B', label: 'III B' },
    { value: 'Other', label: 'Other' },
  ]

  const religions = [
    { value: 'Hinduism', label: 'Hinduism' },
    { value: 'Islam', label: 'Islam' },
    { value: 'Christianity', label: 'Christianity' },
    { value: 'Sikhism', label: 'Sikhism' },
    { value: 'Buddhism', label: 'Buddhism' },
    { value: 'Jainism', label: 'Jainism' },
    { value: 'Other', label: 'Other' },
  ]

  const bloodGroups = [
    { value: 'A+', label: 'A+' },
    { value: 'A-', label: 'A-' },
    { value: 'B+', label: 'B+' },
    { value: 'B-', label: 'B-' },
    { value: 'O+', label: 'O+' },
    { value: 'O-', label: 'O-' },
    { value: 'AB+', label: 'AB+' },
    { value: 'AB-', label: 'AB-' },
  ]

  useEffect(() => {
    const fetchDesignations = async () => {
      try {
        const headers = getAuthHeaders()
        if (!headers) return

        const response = await axios.get('/api/designations', headers)
        if (response.data && Array.isArray(response.data)) {
          const formattedDesignations = response.data.map((designation) => ({
            value: designation._id,
            label:
              designation.name.charAt(0).toUpperCase() + designation.name.slice(1).toLowerCase(),
          }))
          setDesignationOptions(formattedDesignations)
        } else {
          toast.error('Failed to load designations properly')
        }
      } catch (error) {
        console.error('Error fetching designations:', error)
        toast.error(error.response?.data?.message || 'Failed to fetch designations')
      }
    }
    fetchDesignations()
  }, [])

  useEffect(() => {
    const fetchFacultyData = async () => {
      try {
        const headers = getAuthHeaders()
        if (!headers) return

        const response = await axios.get('/api/faculty', headers)
        setFacultyList(response.data)
      } catch (error) {
        console.error('Error fetching faculty data:', error)
        toast.error('Failed to load faculty data')
      }
    }

    fetchFacultyData()
  }, [])

  const handleInputChange = (field, value) => {
    setFormData((prev) => {
      if (field.includes('.')) {
        const [parent, child] = field.split('.')
        return {
          ...prev,
          [parent]: {
            ...prev[parent],
            [child]: value,
          },
        }
      }
      return { ...prev, [field]: value }
    })
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: null }))
    }
  }

  const calculateAge = (dob) => {
    const today = new Date()
    const birthDate = new Date(dob)
    let age = today.getFullYear() - birthDate.getFullYear()
    const monthDiff = today.getMonth() - birthDate.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--
    }
    return age
  }

  const handleDOBChange = (e) => {
    const dob = e.target.value
    const age = calculateAge(dob)
    setFormData({
      ...formData,
      dob: dob,
      age: age.toString(),
    })
  }

  const handlePhoneNumberChange = (e, field) => {
    let value = e.target.value

    if (field === 'mobileNumber') {
      value = value.trim()
      setFormData((prev) => ({
        ...prev,
        [field]: value.replace(/[^0-9]/g, ''),
      }))
    } else {
      const numbers = value
        .split(',')
        .map((num) => num.trim().replace(/[^0-9]/g, ''))
        .filter((num) => num)

      setFormData((prev) => ({
        ...prev,
        [field]: numbers,
      }))
    }
  }

  const customStyles = {
    control: (base) => ({
      ...base,
      minHeight: '38px',
    }),
    menu: (base) => ({
      ...base,
      zIndex: 9999,
    }),
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const headers = getAuthHeaders()
      if (!headers) return

      let response;
      if (editModal.faculty) { // Changed from editMode to editModal
        response = await axios.put(`/api/faculty/${editModal.faculty._id}`, formData, headers)
        toast.success('Faculty updated successfully')
        setEditModal({ show: false, faculty: null }) // Close modal after update
      } else {
        response = await axios.post('/api/faculty', formData, headers)
        toast.success('Registration successful')
      }

      // Reset form
      setFormData({
        firstName: '',
        surName: '',
        fullName: '',
        dob: '',
        gender: '',
        age: '',
        motherTongue: '',
        bloodGroup: '',
        nationality: 'indian',
        religion: '',
        caste: '',
        category: '',
        aadharNumber: '',
        panNumber: '',
        mobileNumber: '',
        alternateNumbers: [],
        alternateEmails: [],
        smsNumbers: [],
        permanentAddress: '',
        temporaryAddress: '',
        email: '',
        designation_id: '',
        department: '',
        password: '',
      })

      // Refresh faculty list
      const updatedList = await axios.get('/api/faculty', headers)
      setFacultyList(updatedList.data)
    } catch (error) {
      console.error('Registration error:', error)
      const errorMessage = error.response?.data?.details?.map((err) => err.message).join(', ') ||
        error.response?.data?.message ||
        'Registration failed'
      toast.error('Registration error: ' + errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  const handleViewDetails = (faculty) => {
    setViewModal({ show: true, faculty })
  }

  const handleEdit = (faculty) => {
    setFormData({
      ...faculty,
      designation_id: faculty.designation_id?._id,
      alternateNumbers: faculty.alternateNumbers || [],
      alternateEmails: faculty.alternateEmails || [],
      smsNumbers: faculty.smsNumbers || [],
      dob: faculty.dob ? new Date(faculty.dob).toISOString().split('T')[0] : '',
      password: '' // Clear password field for security
    });
    setEditModal({ show: true, faculty });
    // Close view modal if it's open
    setViewModal({ show: false, faculty: null });
  }

  const handleDelete = async (facultyId) => {
    setDeleteModal({ show: true, facultyId })
  }

  const confirmDelete = async () => {
    try {
      const headers = getAuthHeaders()
      if (!headers) return

      await axios.delete(`/api/faculty/${deleteModal.facultyId}`, headers)
      toast.success('Faculty deleted successfully')
      setFacultyList(facultyList.filter(f => f._id !== deleteModal.facultyId))
      setDeleteModal({ show: false, facultyId: null })
    } catch (error) {
      console.error('Error deleting faculty:', error)
      toast.error(error.response?.data?.message || 'Failed to delete faculty')
    }
  }

  return (
    <div className="p-4">
      <CCard>
        <CCardHeader>
          <strong>{editModal.show ? 'View' : 'Create'} Faculty/Admin</strong>
        </CCardHeader>
        <CCardBody>
          <CForm onSubmit={handleSubmit}>
            {/* Personal Information */}
            <h5 className="mb-3">Personal Information</h5>
            <div className="d-flex gap-3 mb-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>First Name</CFormLabel>
                <CFormInput
                  type="text"
                  value={formData.firstName}
                  onChange={(e) => handleInputChange('firstName', e.target.value)}
                  placeholder="Enter first name"
                  required
                  disabled={editModal.show}
                />
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Surname</CFormLabel>
                <CFormInput
                  type="text"
                  value={formData.surName}
                  onChange={(e) => handleInputChange('surName', e.target.value)}
                  placeholder="Enter surname"
                  required
                  disabled={editModal.show}
                />
              </div>
            </div>

            <div className="mb-3">
              <CFormLabel>Full Name</CFormLabel>
              <CFormInput
                type="text"
                value={formData.fullName}
                onChange={(e) => handleInputChange('fullName', e.target.value)}
                placeholder="Enter full name"
                required
                disabled={editModal.show}
              />
            </div>

            <div className="d-flex gap-3 mb-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>Date of Birth</CFormLabel>
                <CFormInput type="date" value={formData.dob} onChange={handleDOBChange} required disabled={editModal.show} />
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Gender</CFormLabel>
                <CFormSelect
                  value={formData.gender}
                  onChange={(e) => handleInputChange('gender', e.target.value)}
                  required
                  disabled={editModal.show}
                >
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Transgender">Transgender</option>
                  <option value="Prefer_Not_To_Say">Prefer not to say</option>
                </CFormSelect>
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Age</CFormLabel>
                <CFormInput
                  type="text"
                  value={formData.age}
                  readOnly
                  placeholder="Auto calculated"
                  disabled={editModal.show}
                />
              </div>
            </div>

            {/* Additional Details */}
            <h5 className="mb-3 mt-4">Additional Details</h5>
            <div className="d-flex gap-3 mb-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>Mother Tongue</CFormLabel>
                <CFormInput
                  type="text"
                  value={formData.motherTongue}
                  onChange={(e) => handleInputChange('motherTongue', e.target.value)}
                  placeholder="Enter mother tongue"
                  disabled={editModal.show}
                />
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Blood Group</CFormLabel>
                <CFormSelect
                  value={formData.bloodGroup}
                  onChange={(e) => handleInputChange('bloodGroup', e.target.value)}
                  required
                  disabled={editModal.show}
                >
                  <option value="">Select Blood Group</option>
                  {bloodGroups.map((group) => (
                    <option key={group.value} value={group.value}>
                      {group.label}
                    </option>
                  ))}
                </CFormSelect>
              </div>
            </div>

            <div className="d-flex gap-3 mb-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>Nationality</CFormLabel>
                <CFormSelect
                  value={formData.nationality}
                  onChange={(e) => handleInputChange('nationality', e.target.value)}
                  required
                  disabled={editModal.show}
                >
                  <option value="">Select Nationality</option>
                  <option value="Indian">Indian</option>
                  <option value="Foreigner">Foreigner</option>
                </CFormSelect>
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Religion</CFormLabel>
                <CFormSelect
                  value={formData.religion}
                  onChange={(e) => handleInputChange('religion', e.target.value)}
                  required
                  disabled={editModal.show}
                >
                  <option value="">Select Religion</option>
                  {religions.map((religion) => (
                    <option key={religion.value} value={religion.value}>
                      {religion.label}
                    </option>
                  ))}
                </CFormSelect>
              </div>
            </div>

            <div className="d-flex gap-3 mb-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>Caste</CFormLabel>
                <CFormInput
                  type="text"
                  value={formData.caste}
                  onChange={(e) => handleInputChange('caste', e.target.value)}
                  placeholder="Enter caste"
                  disabled={editModal.show}
                />
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Category</CFormLabel>
                <CFormSelect
                  value={formData.category}
                  onChange={(e) => handleInputChange('category', e.target.value)}
                  required
                  disabled={editModal.show}
                >
                  <option value="">Select Category</option>
                  {categories.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </CFormSelect>
              </div>
            </div>

            {/* Identity Information */}
            <h5 className="mb-3 mt-4">Identity Information</h5>
            <div className="d-flex gap-3 mb-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>Aadhar Number</CFormLabel>
                <CFormInput
                  type="text"
                  value={formData.aadharNumber}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, '').slice(0, 12)
                    handleInputChange('aadharNumber', value)
                  }}
                  placeholder="Enter 12-digit Aadhar number"
                  maxLength={12}
                  disabled={editModal.show}
                />
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>PAN Number</CFormLabel>
                <CFormInput
                  type="text"
                  value={formData.panNumber}
                  onChange={(e) => {
                    const value = e.target.value.toUpperCase().slice(0, 10)
                    handleInputChange('panNumber', value)
                  }}
                  placeholder="Enter PAN number"
                  maxLength={10}
                  disabled={editModal.show}
                />
              </div>
            </div>

            {/* Contact Information */}
            <h5 className="mb-3 mt-4">Contact Information</h5>
            <div className="mb-3">
              <CFormLabel>Mobile Number</CFormLabel>
              <CFormInput
                type="text"
                value={formData.mobileNumber}
                onChange={(e) => handlePhoneNumberChange(e, 'mobileNumber')}
                placeholder="91XXXXXXXXXX"
                required
                disabled={editModal.show}
              />
            </div>

            <div className="mb-3">
              <CFormLabel>Alternate Mobile Numbers</CFormLabel>
              <CFormInput
                type="text"
                value={formData.alternateNumbers.join(', ')}
                onChange={(e) => handlePhoneNumberChange(e, 'alternateNumbers')}
                placeholder="91XXXXXXXXXX, 91XXXXXXXXXX"
                disabled={editModal.show}
              />
            </div>

            <div className="mb-3">
              <CFormLabel>Alternate Emails</CFormLabel>
              <CFormInput
                type="text"
                value={formData.alternateEmails.join(', ')}
                onChange={(e) => {
                  const emails = e.target.value
                    .split(',')
                    .map((email) => email.trim())
                    .filter(Boolean)
                  handleInputChange('alternateEmails', emails)
                }}
                placeholder="example1@email.com, example2@email.com"
                disabled={editModal.show}
              />
            </div>

            <div className="mb-3">
              <CFormLabel>SMS Numbers</CFormLabel>
              <CFormInput
                type="text"
                value={formData.smsNumbers.join(', ')}
                onChange={(e) => handlePhoneNumberChange(e, 'smsNumbers')}
                placeholder="91XXXXXXXXXX, 91XXXXXXXXXX"
                disabled={editModal.show}
              />
            </div>

            {/* Address Information */}
            <h5 className="mb-3 mt-4">Address Information</h5>
            <div className="d-flex gap-3 mb-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>Permanent Address</CFormLabel>
                <CFormTextarea
                  value={formData.permanentAddress}
                  onChange={(e) => handleInputChange('permanentAddress', e.target.value)}
                  rows={3}
                  disabled={editModal.show}
                />
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Temporary Address</CFormLabel>
                <CFormTextarea
                  value={formData.temporaryAddress}
                  onChange={(e) => handleInputChange('temporaryAddress', e.target.value)}
                  rows={3}
                  disabled={editModal.show}
                />
              </div>
            </div>

            {/* Authentication & System Information */}
            <h5 className="mb-3 mt-4">Authentication & System Information</h5>
            <div className="mb-3">
              <CFormLabel>Email</CFormLabel>
              <CFormInput
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                placeholder="Enter email address"
                required
                disabled={editModal.show}
              />
            </div>

            <div className="d-flex gap-3 mb-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>Designation</CFormLabel>
                <Select
                  value={designationOptions.find(
                    (option) => option.value === formData.designation_id,
                  )}
                  onChange={(selected) =>
                    handleInputChange('designation_id', selected?.value || '')
                  }
                  options={designationOptions}
                  isSearchable
                  required
                  placeholder="Select designation..."
                  styles={customStyles}
                  isDisabled={editModal.show}
                />
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Department</CFormLabel>
                <CFormInput
                  type="text"
                  value={formData.department}
                  onChange={(e) => handleInputChange('department', e.target.value)}
                  placeholder="Enter department"
                  required
                  disabled={editModal.show}
                />
              </div>
            </div>

            <div className="mb-3">
              <CFormLabel>Password</CFormLabel>
              <CFormInput
                type="password"
                value={formData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                placeholder="Enter password"
                required
                disabled={editModal.show}
              />
            </div>

            <div className="d-flex justify-content-end">
              <CButton
                type="submit"
                color="primary"
                disabled={isLoading || Object.keys(formErrors).length > 0 || editModal.show}
              >
                {isLoading ? (
                  <>
                    <CSpinner size="sm" className="me-2" />
                    Creating...
                  </>
                ) : (
                  'Create Faculty/Admin'
                )}
              </CButton>
            </div>
          </CForm>
        </CCardBody>
      </CCard>

      <CCard className="mt-4">
        <CCardHeader>
          <strong>Faculty and Admin List</strong>
        </CCardHeader>
        <CCardBody>
          <CTable hover bordered>
            <CTableHead>
              <CTableRow>
                <CTableHeaderCell>Designation</CTableHeaderCell>
                <CTableHeaderCell>Full Name</CTableHeaderCell>
                <CTableHeaderCell>Email</CTableHeaderCell>
                <CTableHeaderCell>Actions</CTableHeaderCell>
              </CTableRow>
            </CTableHead>
            <CTableBody>
              {facultyList.map((faculty) => (
                <CTableRow key={faculty._id}>
                  <CTableDataCell>{faculty.designation_id?.name}</CTableDataCell>
                  <CTableDataCell>{faculty.fullName || `${faculty.firstName} ${faculty.surName}`.trim()}</CTableDataCell>
                  <CTableDataCell>{faculty.email}</CTableDataCell>
                  <CTableDataCell>
                    <div className="d-flex gap-2">
                      <CButton color="info" size="sm" onClick={() => handleViewDetails(faculty)}>
                        View
                      </CButton>
                      <CButton color="warning" size="sm" onClick={() => handleEdit(faculty)}>
                        Edit
                      </CButton>
                      <CButton color="danger" size="sm" onClick={() => handleDelete(faculty._id)}>
                        Delete
                      </CButton>
                    </div>
                  </CTableDataCell>
                </CTableRow>
              ))}
            </CTableBody>
          </CTable>
        </CCardBody>
      </CCard>

      {/* View Details Modal */}
      <CModal visible={viewModal.show} onClose={() => setViewModal({ show: false, faculty: null })} size="lg">
        <CModalHeader closeButton>
          <strong>View Faculty Details</strong>
        </CModalHeader>
        <CModalBody>
          {viewModal.faculty && (
            <div className="row g-3">
              {/* Personal Information */}
              <div className="col-12">
                <h6 className="border-bottom pb-2">Personal Information</h6>
              </div>
              <div className="col-md-4">
                <strong>First Name:</strong> {viewModal.faculty.firstName}
              </div>
              <div className="col-md-4">
                <strong>Surname:</strong> {viewModal.faculty.surName}
              </div>
              <div className="col-md-4">
                <strong>Full Name:</strong> {viewModal.faculty.fullName || `${viewModal.faculty.firstName} ${viewModal.faculty.surName}`.trim()}
              </div>
              <div className="col-md-4">
                <strong>Date of Birth:</strong> {new Date(viewModal.faculty.dob).toLocaleDateString()}
              </div>
              <div className="col-md-4">
                <strong>Gender:</strong> {viewModal.faculty.gender}
              </div>
              <div className="col-md-4">
                <strong>Age:</strong> {viewModal.faculty.age}
              </div>

              {/* Additional Details */}
              <div className="col-12">
                <h6 className="border-bottom pb-2 mt-3">Additional Details</h6>
              </div>
              <div className="col-md-4">
                <strong>Mother Tongue:</strong> {viewModal.faculty.motherTongue}
              </div>
              <div className="col-md-4">
                <strong>Blood Group:</strong> {viewModal.faculty.bloodGroup}
              </div>
              <div className="col-md-4">
                <strong>Nationality:</strong> {viewModal.faculty.nationality}
              </div>
              <div className="col-md-4">
                <strong>Religion:</strong> {viewModal.faculty.religion}
              </div>
              <div className="col-md-4">
                <strong>Caste:</strong> {viewModal.faculty.caste}
              </div>
              <div className="col-md-4">
                <strong>Category:</strong> {viewModal.faculty.category}
              </div>

              {/* Identity Information */}
              <div className="col-12">
                <h6 className="border-bottom pb-2 mt-3">Identity Information</h6>
              </div>
              <div className="col-md-6">
                <strong>Aadhar Number:</strong> {viewModal.faculty.aadharNumber}
              </div>
              <div className="col-md-6">
                <strong>PAN Number:</strong> {viewModal.faculty.panNumber}
              </div>

              {/* Contact Information */}
              <div className="col-12">
                <h6 className="border-bottom pb-2 mt-3">Contact Information</h6>
              </div>
              <div className="col-md-6">
                <strong>Mobile Number:</strong> {viewModal.faculty.mobileNumber}
              </div>
              <div className="col-md-6">
                <strong>Email:</strong> {viewModal.faculty.email}
              </div>
              <div className="col-12">
                <strong>Alternate Numbers:</strong> {viewModal.faculty.alternateNumbers?.join(', ') || 'N/A'}
              </div>
              <div className="col-12">
                <strong>Alternate Emails:</strong> {viewModal.faculty.alternateEmails?.join(', ') || 'N/A'}
              </div>
              <div className="col-12">
                <strong>SMS Numbers:</strong> {viewModal.faculty.smsNumbers?.join(', ') || 'N/A'}
              </div>

              {/* Address Information */}
              <div className="col-12">
                <h6 className="border-bottom pb-2 mt-3">Address Information</h6>
              </div>
              <div className="col-12">
                <strong>Permanent Address:</strong>
                <p className="mb-0">{viewModal.faculty.permanentAddress || 'N/A'}</p>
              </div>
              <div className="col-12">
                <strong>Temporary Address:</strong>
                <p className="mb-0">{viewModal.faculty.temporaryAddress || 'N/A'}</p>
              </div>

              {/* Professional Information */}
              <div className="col-12">
                <h6 className="border-bottom pb-2 mt-3">Professional Information</h6>
              </div>
              <div className="col-md-6">
                <strong>Designation:</strong> {viewModal.faculty.designation_id?.name}
              </div>
              <div className="col-md-6">
                <strong>Department:</strong> {viewModal.faculty.department}
              </div>
            </div>
          )}
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setViewModal({ show: false, faculty: null })}>
            Close
          </CButton>
        </CModalFooter>
      </CModal>

      <CModal
        visible={editModal.show}
        onClose={() => {
          setEditModal({ show: false, faculty: null })
          setFormData({
            firstName: '',
            surName: '',
            fullName: '',
            dob: '',
            gender: '',
            age: '',
            motherTongue: '',
            bloodGroup: '',
            nationality: 'indian',
            religion: '',
            caste: '',
            category: '',
            aadharNumber: '',
            panNumber: '',
            mobileNumber: '',
            alternateNumbers: [],
            alternateEmails: [],
            smsNumbers: [],
            permanentAddress: '',
            temporaryAddress: '',
            email: '',
            designation_id: '',
            department: '',
            password: '',
          })
        }}
        size="lg"
      >
        <CModalHeader closeButton>
          <strong>Edit Faculty</strong>
        </CModalHeader>
        <CModalBody>
          <CForm onSubmit={handleSubmit}>
            {/* Personal Information */}
            <h5 className="mb-3">Personal Information</h5>
            <div className="d-flex gap-3 mb-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>First Name</CFormLabel>
                <CFormInput
                  type="text"
                  value={formData.firstName}
                  onChange={(e) => handleInputChange('firstName', e.target.value)}
                  placeholder="Enter first name"
                  required
                />
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Surname</CFormLabel>
                <CFormInput
                  type="text"
                  value={formData.surName}
                  onChange={(e) => handleInputChange('surName', e.target.value)}
                  placeholder="Enter surname"
                  required
                />
              </div>
            </div>

            <div className="mb-3">
              <CFormLabel>Full Name</CFormLabel>
              <CFormInput
                type="text"
                value={formData.fullName}
                onChange={(e) => handleInputChange('fullName', e.target.value)}
                placeholder="Enter full name"
                required
              />
            </div>

            <div className="d-flex gap-3 mb-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>Date of Birth</CFormLabel>
                <CFormInput type="date" value={formData.dob} onChange={handleDOBChange} required />
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Gender</CFormLabel>
                <CFormSelect
                  value={formData.gender}
                  onChange={(e) => handleInputChange('gender', e.target.value)}
                  required
                >
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Transgender">Transgender</option>
                  <option value="Prefer_Not_To_Say">Prefer not to say</option>
                </CFormSelect>
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Age</CFormLabel>
                <CFormInput
                  type="text"
                  value={formData.age}
                  readOnly
                  placeholder="Auto calculated"
                />
              </div>
            </div>

            {/* Additional Details */}
            <h5 className="mb-3 mt-4">Additional Details</h5>
            <div className="d-flex gap-3 mb-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>Mother Tongue</CFormLabel>
                <CFormInput
                  type="text"
                  value={formData.motherTongue}
                  onChange={(e) => handleInputChange('motherTongue', e.target.value)}
                  placeholder="Enter mother tongue"
                />
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Blood Group</CFormLabel>
                <CFormSelect
                  value={formData.bloodGroup}
                  onChange={(e) => handleInputChange('bloodGroup', e.target.value)}
                  required
                >
                  <option value="">Select Blood Group</option>
                  {bloodGroups.map((group) => (
                    <option key={group.value} value={group.value}>
                      {group.label}
                    </option>
                  ))}
                </CFormSelect>
              </div>
            </div>

            <div className="d-flex gap-3 mb-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>Nationality</CFormLabel>
                <CFormSelect
                  value={formData.nationality}
                  onChange={(e) => handleInputChange('nationality', e.target.value)}
                  required
                >
                  <option value="">Select Nationality</option>
                  <option value="Indian">Indian</option>
                  <option value="Foreigner">Foreigner</option>
                </CFormSelect>
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Religion</CFormLabel>
                <CFormSelect
                  value={formData.religion}
                  onChange={(e) => handleInputChange('religion', e.target.value)}
                  required
                >
                  <option value="">Select Religion</option>
                  {religions.map((religion) => (
                    <option key={religion.value} value={religion.value}>
                      {religion.label}
                    </option>
                  ))}
                </CFormSelect>
              </div>
            </div>

            <div className="d-flex gap-3 mb-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>Caste</CFormLabel>
                <CFormInput
                  type="text"
                  value={formData.caste}
                  onChange={(e) => handleInputChange('caste', e.target.value)}
                  placeholder="Enter caste"
                />
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Category</CFormLabel>
                <CFormSelect
                  value={formData.category}
                  onChange={(e) => handleInputChange('category', e.target.value)}
                  required
                >
                  <option value="">Select Category</option>
                  {categories.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </CFormSelect>
              </div>
            </div>

            {/* Identity Information */}
            <h5 className="mb-3 mt-4">Identity Information</h5>
            <div className="d-flex gap-3 mb-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>Aadhar Number</CFormLabel>
                <CFormInput
                  type="text"
                  value={formData.aadharNumber}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, '').slice(0, 12)
                    handleInputChange('aadharNumber', value)
                  }}
                  placeholder="Enter 12-digit Aadhar number"
                  maxLength={12}
                />
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>PAN Number</CFormLabel>
                <CFormInput
                  type="text"
                  value={formData.panNumber}
                  onChange={(e) => {
                    const value = e.target.value.toUpperCase().slice(0, 10)
                    handleInputChange('panNumber', value)
                  }}
                  placeholder="Enter PAN number"
                  maxLength={10}
                />
              </div>
            </div>

            {/* Contact Information */}
            <h5 className="mb-3 mt-4">Contact Information</h5>
            <div className="mb-3">
              <CFormLabel>Mobile Number</CFormLabel>
              <CFormInput
                type="text"
                value={formData.mobileNumber}
                onChange={(e) => handlePhoneNumberChange(e, 'mobileNumber')}
                placeholder="91XXXXXXXXXX"
                required
              />
            </div>

            <div className="mb-3">
              <CFormLabel>Alternate Mobile Numbers</CFormLabel>
              <CFormInput
                type="text"
                value={formData.alternateNumbers.join(', ')}
                onChange={(e) => handlePhoneNumberChange(e, 'alternateNumbers')}
                placeholder="91XXXXXXXXXX, 91XXXXXXXXXX"
              />
            </div>

            <div className="mb-3">
              <CFormLabel>Alternate Emails</CFormLabel>
              <CFormInput
                type="text"
                value={formData.alternateEmails.join(', ')}
                onChange={(e) => {
                  const emails = e.target.value
                    .split(',')
                    .map((email) => email.trim())
                    .filter(Boolean)
                  handleInputChange('alternateEmails', emails)
                }}
                placeholder="example1@email.com, example2@email.com"
              />
            </div>

            <div className="mb-3">
              <CFormLabel>SMS Numbers</CFormLabel>
              <CFormInput
                type="text"
                value={formData.smsNumbers.join(', ')}
                onChange={(e) => handlePhoneNumberChange(e, 'smsNumbers')}
                placeholder="91XXXXXXXXXX, 91XXXXXXXXXX"
              />
            </div>

            {/* Address Information */}
            <h5 className="mb-3 mt-4">Address Information</h5>
            <div className="d-flex gap-3 mb-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>Permanent Address</CFormLabel>
                <CFormTextarea
                  value={formData.permanentAddress}
                  onChange={(e) => handleInputChange('permanentAddress', e.target.value)}
                  rows={3}
                />
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Temporary Address</CFormLabel>
                <CFormTextarea
                  value={formData.temporaryAddress}
                  onChange={(e) => handleInputChange('temporaryAddress', e.target.value)}
                  rows={3}
                />
              </div>
            </div>

            {/* Authentication & System Information */}
            <h5 className="mb-3 mt-4">Authentication & System Information</h5>
            <div className="mb-3">
              <CFormLabel>Email</CFormLabel>
              <CFormInput
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                placeholder="Enter email address"
                required
              />
            </div>

            <div className="d-flex gap-3 mb-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>Designation</CFormLabel>
                <Select
                  value={designationOptions.find(
                    (option) => option.value === formData.designation_id,
                  )}
                  onChange={(selected) =>
                    handleInputChange('designation_id', selected?.value || '')
                  }
                  options={designationOptions}
                  isSearchable
                  required
                  placeholder="Select designation..."
                  styles={customStyles}
                />
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Department</CFormLabel>
                <CFormInput
                  type="text"
                  value={formData.department}
                  onChange={(e) => handleInputChange('department', e.target.value)}
                  placeholder="Enter department"
                  required
                />
              </div>
            </div>

            <div className="mb-3">
              <CFormLabel>Password</CFormLabel>
              <CFormInput
                type="password"
                value={formData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                placeholder="Enter password"
              />
              <CFormText>Leave blank to keep existing password</CFormText>
            </div>

            <div className="d-flex justify-content-end gap-2">
              <CButton
                type="submit"
                color="primary"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <CSpinner size="sm" className="me-2" />
                    Updating...
                  </>
                ) : (
                  'Update Faculty'
                )}
              </CButton>
              <CButton
                color="secondary"
                onClick={() => {
                  setEditModal({ show: false, faculty: null });
                  setFormData({
                    firstName: '',
                    surName: '',
                    fullName: '',
                    dob: '',
                    gender: '',
                    age: '',
                    motherTongue: '',
                    bloodGroup: '',
                    nationality: 'indian',
                    religion: '',
                    caste: '',
                    category: '',
                    aadharNumber: '',
                    panNumber: '',
                    mobileNumber: '',
                    alternateNumbers: [],
                    alternateEmails: [],
                    smsNumbers: [],
                    permanentAddress: '',
                    temporaryAddress: '',
                    email: '',
                    designation_id: '',
                    department: '',
                    password: '',
                  });
                }}
              >
                Cancel
              </CButton>
            </div>
          </CForm>
        </CModalBody>
      </CModal>

      {/* Delete Confirmation Modal */}
      <CModal visible={deleteModal.show} onClose={() => setDeleteModal({ show: false, facultyId: null })} alignment="center">
        <CModalHeader closeButton>
          <strong>Confirm Delete</strong>
        </CModalHeader>
        <CModalBody>
          Are you sure you want to delete this faculty member? This action cannot be undone.
        </CModalBody>
        <CModalFooter>
          <CButton color="danger" onClick={confirmDelete}>
            Delete
          </CButton>
          <CButton
            color="secondary"
            onClick={() => setDeleteModal({ show: false, facultyId: null })}
          >
            Cancel
          </CButton>
        </CModalFooter>
      </CModal>
    </div>
  )
}

export default CreateFacultyAdmin
