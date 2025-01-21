import React, { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import PropTypes from 'prop-types'
import {
  CCard,
  CCardBody,
  CCardHeader,
  CForm,
  CFormInput,
  CFormLabel,
  CButton,
  CSpinner,
  CTable,
  CTableHead,
  CTableRow,
  CTableHeaderCell,
  CTableBody,
  CFormSelect,
  CTableDataCell,
  CPagination,
  CModal,
  CModalHeader,
  CModalBody,
  CModalFooter,
  CInputGroup,
} from '@coreui/react'
import { toast } from 'react-toastify'

const StudentDetailsModal = ({ student, onClose }) => {
  if (!student) return null

  console.log('Mentor data:', student.mentor_id)

  return (
    <CModal visible={true} onClose={onClose} size="lg">
      <CModalHeader closeButton>
        <h5>Student Details</h5>
      </CModalHeader>
      <CModalBody>
        <div className="row g-3">
          {/* Personal Information */}
          <div className="col-12">
            <h6 className="border-bottom pb-2">Personal Information</h6>
          </div>
          <div className="col-md-4">
            <strong>First Name:</strong> {student.firstName}
          </div>
          <div className="col-md-4">
            <strong>Surname:</strong> {student.surName}
          </div>
          <div className="col-md-4">
            <strong>Full Name:</strong> {student.fullName}
          </div>
          <div className="col-md-4">
            <strong>Father&apos;s Name:</strong> {student.fatherName}
          </div>
          <div className="col-md-4">
            <strong>Mother&apos;s Name:</strong> {student.motherName}
          </div>
          <div className="col-md-4">
            <strong>Date of Birth:</strong> {new Date(student.dob).toLocaleDateString()}
          </div>
          <div className="col-md-4">
            <strong>Gender:</strong> {student.gender}
          </div>
          <div className="col-md-4">
            <strong>Age:</strong> {student.age}
          </div>
          <div className="col-md-4">
            <strong>Aadhar Number:</strong> {student.aadharNumber || 'Not provided'}
          </div>
          <div className="col-md-4">
            <strong>PAN Number:</strong> {student.panNumber || 'Not provided'}
          </div>

          {/* Additional Personal Details */}
          <div className="col-12">
            <h6 className="border-bottom pb-2 mt-3">Additional Details</h6>
          </div>
          <div className="col-md-4">
            <strong>Place of Birth:</strong> {student.placeOfBirth}
          </div>
          <div className="col-md-4">
            <strong>Mother Tongue:</strong> {student.motherTongue}
          </div>
          <div className="col-md-4">
            <strong>Blood Group:</strong> {student.bloodGroup}
          </div>
          <div className="col-md-4">
            <strong>Nationality:</strong> {student.nationality}
          </div>
          <div className="col-md-4">
            <strong>Religion:</strong> {student.religion}
          </div>
          <div className="col-md-4">
            <strong>Caste:</strong> {student.caste}
          </div>
          <div className="col-md-4">
            <strong>Category:</strong> {student.category}
          </div>

          {/* Contact Information */}
          <div className="col-12">
            <h6 className="border-bottom pb-2 mt-3">Contact Information</h6>
          </div>
          <div className="col-md-6">
            <strong>Mobile Number:</strong> {student.mobileNumber}
          </div>
          <div className="col-md-6">
            <strong>Email:</strong> {student.email}
          </div>
          <div className="col-md-6">
            <strong>Alternate Numbers:</strong> {student.alternateNumbers?.join(', ') || 'None'}
          </div>
          <div className="col-md-6">
            <strong>Father&apos;s Numbers:</strong> {student.fatherNumbers?.join(', ') || 'None'}
          </div>
          <div className="col-md-6">
            <strong>Mother&apos;s Numbers:</strong> {student.motherNumbers?.join(', ') || 'None'}
          </div>
          <div className="col-md-6">
            <strong>SMS Number:</strong> {student.mobileNumber || 'Not provided'}
          </div>
          <div className="col-md-6">
            <strong>Father&apos;s Occupation:</strong> {student.fatherOccupation || 'Not provided'}
          </div>
          <div className="col-md-6">
            <strong>Mother&apos;s Occupation:</strong> {student.motherOccupation || 'Not provided'}
          </div>
          <div className="col-md-6">
            <strong>Family Annual Income:</strong>{' '}
            {student.familyAnnualIncome ? `₹${student.familyAnnualIncome}` : 'Not provided'}
          </div>

          {/* Address Information */}
          <div className="col-12">
            <h6 className="border-bottom pb-2 mt-3">Address Information</h6>
          </div>
          <div className="col-md-6">
            <strong>Permanent Address:</strong>
            <p>{student.permanentAddress}</p>
          </div>
          <div className="col-md-6">
            <strong>Temporary Address:</strong>
            <p>{student.temporaryAddress}</p>
          </div>

          {/* Academic Information */}
          <div className="col-12">
            <h6 className="border-bottom pb-2 mt-3">Academic Information</h6>
          </div>
          <div className="col-md-4">
            <strong>Roll Number:</strong> {student.rollNumber}
          </div>
          <div className="col-md-4">
            <strong>University Roll Number:</strong> {student.universityRollNumber}
          </div>
          <div className="col-md-4">
            <strong>University Additional Number:</strong> {student.universityAdditionalNumber}
          </div>
          <div className="col-md-3">
            <strong>Branch:</strong> {student.branch_id?.name}
          </div>
          <div className="col-md-3">
            <strong>Year:</strong> {student.year_id?.name}
          </div>
          <div className="col-md-3">
            <strong>Division:</strong> {student.division_id?.name}
          </div>
          <div className="col-md-3">
            <strong>Batch:</strong> {student.batch_id?.name}
          </div>

          {/* Subjects */}
          <div className="col-12">
            <h6 className="border-bottom pb-2 mt-3">Subjects</h6>
          </div>
          <div className="col-md-6">
            <strong>Main Subjects:</strong>
            <ul>
              {student.subjects?.main?.map((subject, index) => (
                <li key={index}>{subject.subject_name}</li>
              ))}
            </ul>
          </div>
          <div className="col-md-6">
            <strong>Elective Subjects:</strong>
            <ul>
              {student.subjects?.elective?.map((subject, index) => (
                <li key={index}>{subject.subject_name}</li>
              ))}
            </ul>
          </div>

          <div className="col-12">
            <h6 className="border-bottom pb-2 mt-3">Additional Information</h6>
          </div>
          <div className="col-md-6">
            <strong>Documents Status:</strong> {student.documentsComplete}
          </div>
          <div className="col-12">
            <strong>Remarks:</strong>
            <p>{student.remarks || 'No remarks'}</p>
          </div>

          <div className="col-12">
            <h6 className="border-bottom pb-2 mt-3">Authentication Details</h6>
          </div>
          <div className="col-md-6">
            <strong>Username:</strong> {student.username}
          </div>

          <div className="col-12">
            <h6 className="border-bottom pb-2 mt-3">Mentor Information</h6>
          </div>
          <div className="col-md-6">
            <strong>Mentor Faculty:</strong>{' '}
            {student.mentor_id ? (
              <>
                {student.mentor_id.name}
                {student.mentor_id.designation_id && (
                  <span className="text-muted"> ({student.mentor_id.designation_id.name})</span>
                )}
              </>
            ) : (
              'Not assigned'
            )}
          </div>

          <div className="col-12">
            <h6 className="border-bottom pb-2 mt-3">Designation Information</h6>
          </div>
          <div className="col-md-6">
            <strong>Designation:</strong> {student.designation_id?.name || 'Not assigned'}
          </div>
        </div>
      </CModalBody>
      <CModalFooter>
        <CButton color="secondary" onClick={onClose}>
          Close
        </CButton>
      </CModalFooter>
    </CModal>
  )
}

StudentDetailsModal.propTypes = {
  student: PropTypes.object,
  onClose: PropTypes.func.isRequired,
}

const EditStudentModal = ({ student, onClose, onUpdate, options, getAuthHeaders }) => {
  const [editData, setEditData] = useState({
    firstName: student.firstName || '',
    surName: student.surName || '',
    fatherName: student.fatherName || '',
    motherName: student.motherName || '',
    fullName: student.fullName || '',
    dob: student.dob ? new Date(student.dob).toISOString().split('T')[0] : '',
    gender: student.gender || '',
    age: student.age || '',
    placeOfBirth: student.placeOfBirth || '',
    motherTongue: student.motherTongue || '',
    bloodGroup: student.bloodGroup || '',
    nationality: student.nationality || 'indian',
    religion: student.religion || '',
    caste: student.caste || '',
    category: student.category || '',
    aadharNumber: student.aadharNumber || '',
    panNumber: student.panNumber || '',
    mobileNumber: student.mobileNumber || '',
    alternateNumbers: student.alternateNumbers || [],
    fatherNumbers: student.fatherNumbers || [],
    motherNumbers: student.motherNumbers || [],
    email: student.email || '',
    fatherOccupation: student.fatherOccupation || '',
    motherOccupation: student.motherOccupation || '',
    familyAnnualIncome: student.familyAnnualIncome || '',
    permanentAddress: student.permanentAddress || '',
    temporaryAddress: student.temporaryAddress || '',
    mentor_id: student.mentor_id?._id || '',
    universityRollNumber: student.universityRollNumber || '',
    universityAdditionalNumber: student.universityAdditionalNumber || '',
    rollNumber: student.rollNumber || '',
    branch_id: student.branch_id?._id || '',
    year_id: student.year_id?._id || '',
    batch_id: student.batch_id?._id || '',
    division_id: student.division_id?._id || '',
    designation_id: student.designation_id?._id || '',
    documentsComplete: student.documentsComplete || '',
    remarks: student.remarks || '',
    username: student.username || '', // Add this line
    password: '', // Add password field
  })

  const [loading, setLoading] = useState(false)
  const [mentors, setMentors] = useState([])
  const [showPassword, setShowPassword] = useState(false)
  const [isPasswordTouched, setIsPasswordTouched] = useState(false)

  useEffect(() => {
    const fetchMentors = async () => {
      try {
        const response = await axios.get(
          'http://localhost:5000/api/registers/teachers',
          getAuthHeaders(),
        )
        setMentors(response.data)
      } catch (error) {
        console.error('Error fetching mentors:', error)
        toast.error('Failed to load mentors')
      }
    }
    fetchMentors()
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      // Password validation
      if (editData.password && (editData.password.length < 6 || editData.password.length > 12)) {
        toast.error('Password must be between 6 and 12 characters')
        return
      }

      // If password is empty, remove it from the update data
      const updateData = { ...editData }
      if (!updateData.password) {
        delete updateData.password
      }

      const response = await axios.put(
        `http://localhost:5000/api/student-registration/update/${student._id}`,
        updateData,
        getAuthHeaders(),
      )
      toast.success('Student updated successfully')
      onUpdate(response.data)
      onClose()
    } catch (error) {
      console.error('Error updating student:', error)
      toast.error(error.response?.data?.message || 'Failed to update student')
    } finally {
      setLoading(false)
    }
  }

  return (
    <CModal visible={true} onClose={onClose} size="xl">
      <CModalHeader closeButton>
        <h5>Edit Student</h5>
      </CModalHeader>
      <CModalBody>
        <CForm onSubmit={handleSubmit}>
          <div className="row g-3">
            {/* Personal Information */}
            <div className="col-12">
              <h6 className="border-bottom pb-2">Personal Information</h6>
            </div>
            <div className="col-md-4">
              <CFormLabel>First Name</CFormLabel>
              <CFormInput
                value={editData.firstName}
                onChange={(e) => setEditData((prev) => ({ ...prev, firstName: e.target.value }))}
                required
              />
            </div>
            <div className="col-md-4">
              <CFormLabel>Surname</CFormLabel>
              <CFormInput
                value={editData.surName}
                onChange={(e) => setEditData((prev) => ({ ...prev, surName: e.target.value }))}
                required
              />
            </div>
            <div className="col-md-4">
              <CFormLabel>Father&apos;s Name</CFormLabel>
              <CFormInput
                value={editData.fatherName}
                onChange={(e) => setEditData((prev) => ({ ...prev, fatherName: e.target.value }))}
              />
            </div>
            <div className="col-md-4">
              <CFormLabel>Mother&apos;s Name</CFormLabel>
              <CFormInput
                value={editData.motherName}
                onChange={(e) => setEditData((prev) => ({ ...prev, motherName: e.target.value }))}
              />
            </div>
            <div className="col-md-4">
              <CFormLabel>Date of Birth</CFormLabel>
              <CFormInput
                type="date"
                value={editData.dob}
                onChange={(e) => setEditData((prev) => ({ ...prev, dob: e.target.value }))}
              />
            </div>
            <div className="col-md-4">
              <CFormLabel>Gender</CFormLabel>
              <CFormSelect
                value={editData.gender}
                onChange={(e) => setEditData((prev) => ({ ...prev, gender: e.target.value }))}
              >
                <option value="">Select Gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </CFormSelect>
            </div>

            {/* Additional Personal Details */}
            <div className="col-12">
              <h6 className="border-bottom pb-2">Additional Details</h6>
            </div>
            <div className="col-md-4">
              <CFormLabel>Place of Birth</CFormLabel>
              <CFormInput
                value={editData.placeOfBirth}
                onChange={(e) => setEditData((prev) => ({ ...prev, placeOfBirth: e.target.value }))}
              />
            </div>
            <div className="col-md-4">
              <CFormLabel>Mother Tongue</CFormLabel>
              <CFormInput
                value={editData.motherTongue}
                onChange={(e) => setEditData((prev) => ({ ...prev, motherTongue: e.target.value }))}
              />
            </div>
            <div className="col-md-4">
              <CFormLabel>Blood Group</CFormLabel>
              <CFormSelect
                value={editData.bloodGroup}
                onChange={(e) => setEditData((prev) => ({ ...prev, bloodGroup: e.target.value }))}
              >
                <option value="">Select Blood Group</option>
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((group) => (
                  <option key={group} value={group}>
                    {group}
                  </option>
                ))}
              </CFormSelect>
            </div>

            {/* Identity Information */}
            <div className="col-12">
              <h6 className="border-bottom pb-2">Identity Information</h6>
            </div>
            <div className="col-md-4">
              <CFormLabel>Aadhar Number</CFormLabel>
              <CFormInput
                value={editData.aadharNumber}
                onChange={(e) => setEditData((prev) => ({ ...prev, aadharNumber: e.target.value }))}
              />
            </div>
            <div className="col-md-4">
              <CFormLabel>PAN Number</CFormLabel>
              <CFormInput
                value={editData.panNumber}
                onChange={(e) => setEditData((prev) => ({ ...prev, panNumber: e.target.value }))}
              />
            </div>

            {/* Contact Information */}
            <div className="col-12">
              <h6 className="border-bottom pb-2">Contact Information</h6>
            </div>
            <div className="col-md-4">
              <CFormLabel>Mobile Number</CFormLabel>
              <CFormInput
                value={editData.mobileNumber}
                onChange={(e) => setEditData((prev) => ({ ...prev, mobileNumber: e.target.value }))}
                required
              />
            </div>
            <div className="col-md-4">
              <CFormLabel>Email</CFormLabel>
              <CFormInput
                type="email"
                value={editData.email}
                onChange={(e) => setEditData((prev) => ({ ...prev, email: e.target.value }))}
                required
              />
            </div>
            <div className="col-md-4">
              <CFormLabel>Father&apos;s Occupation</CFormLabel>
              <CFormInput
                value={editData.fatherOccupation}
                onChange={(e) =>
                  setEditData((prev) => ({ ...prev, fatherOccupation: e.target.value }))
                }
              />
            </div>
            <div className="col-md-4">
              <CFormLabel>Mother&apos;s Occupation</CFormLabel>
              <CFormInput
                value={editData.motherOccupation}
                onChange={(e) =>
                  setEditData((prev) => ({ ...prev, motherOccupation: e.target.value }))
                }
              />
            </div>
            <div className="col-md-4">
              <CFormLabel>Family Annual Income</CFormLabel>
              <CFormInput
                type="number"
                value={editData.familyAnnualIncome}
                onChange={(e) =>
                  setEditData((prev) => ({ ...prev, familyAnnualIncome: e.target.value }))
                }
              />
            </div>

            {/* Address Information */}
            <div className="col-12">
              <h6 className="border-bottom pb-2">Address Information</h6>
            </div>
            <div className="col-md-6">
              <CFormLabel>Permanent Address</CFormLabel>
              <CFormInput
                as="textarea"
                rows={3}
                value={editData.permanentAddress}
                onChange={(e) =>
                  setEditData((prev) => ({ ...prev, permanentAddress: e.target.value }))
                }
              />
            </div>
            <div className="col-md-6">
              <CFormLabel>Temporary Address</CFormLabel>
              <CFormInput
                as="textarea"
                rows={3}
                value={editData.temporaryAddress}
                onChange={(e) =>
                  setEditData((prev) => ({ ...prev, temporaryAddress: e.target.value }))
                }
              />
            </div>

            {/* Academic Information */}
            <div className="col-12">
              <h6 className="border-bottom pb-2">Academic Information</h6>
            </div>
            <div className="col-md-4">
              <CFormLabel>Roll Number</CFormLabel>
              <CFormInput
                value={editData.rollNumber}
                onChange={(e) => setEditData((prev) => ({ ...prev, rollNumber: e.target.value }))}
                required
              />
            </div>
            <div className="col-md-4">
              <CFormLabel>University Roll Number</CFormLabel>
              <CFormInput
                value={editData.universityRollNumber}
                onChange={(e) =>
                  setEditData((prev) => ({ ...prev, universityRollNumber: e.target.value }))
                }
                required
              />
            </div>
            <div className="col-md-4">
              <CFormLabel>Branch</CFormLabel>
              <CFormSelect
                value={editData.branch_id}
                onChange={(e) => setEditData((prev) => ({ ...prev, branch_id: e.target.value }))}
                required
              >
                <option value="">Select Branch</option>
                {options.branches.map((branch) => (
                  <option key={branch.value} value={branch.value}>
                    {branch.label}
                  </option>
                ))}
              </CFormSelect>
            </div>
            <div className="col-md-4">
              <CFormLabel>Year</CFormLabel>
              <CFormSelect
                value={editData.year_id}
                onChange={(e) => setEditData((prev) => ({ ...prev, year_id: e.target.value }))}
                required
              >
                <option value="">Select Year</option>
                {options.years.map((year) => (
                  <option key={year.value} value={year.value}>
                    {year.label}
                  </option>
                ))}
              </CFormSelect>
            </div>
            <div className="col-md-4">
              <CFormLabel>Division</CFormLabel>
              <CFormSelect
                value={editData.division_id}
                onChange={(e) => setEditData((prev) => ({ ...prev, division_id: e.target.value }))}
                required
              >
                <option value="">Select Division</option>
                {options.divisions.map((division) => (
                  <option key={division.value} value={division.value}>
                    {division.label}
                  </option>
                ))}
              </CFormSelect>
            </div>
            <div className="col-md-4">
              <CFormLabel>Batch</CFormLabel>
              <CFormSelect
                value={editData.batch_id}
                onChange={(e) => setEditData((prev) => ({ ...prev, batch_id: e.target.value }))}
                required
              >
                <option value="">Select Batch</option>
                {options.batches.map((batch) => (
                  <option key={batch.value} value={batch.value}>
                    {batch.label}
                  </option>
                ))}
              </CFormSelect>
            </div>

            {/* Add this section before Additional Academic Information */}
            <div className="col-12">
              <h6 className="border-bottom pb-2">Authentication Details</h6>
            </div>
            <div className="col-md-6">
              <CFormLabel>Username</CFormLabel>
              <CFormInput
                value={editData.username}
                onChange={(e) => setEditData((prev) => ({ ...prev, username: e.target.value }))}
                required
              />
            </div>

            {/* Add this section before the Additional Academic Information section */}
            <div className="col-12">
              <h6 className="border-bottom pb-2">Security</h6>
            </div>
            <div className="col-md-6">
              <CFormLabel>Password (leave blank to keep existing)</CFormLabel>
              <CInputGroup>
                <CFormInput
                  type={showPassword ? 'text' : 'password'}
                  value={editData.password}
                  onChange={(e) => {
                    setEditData((prev) => ({ ...prev, password: e.target.value }))
                    setIsPasswordTouched(true)
                  }}
                  placeholder="Enter new password"
                />
                <CButton
                  type="button"
                  color="secondary"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </CButton>
              </CInputGroup>
              {isPasswordTouched &&
                editData.password &&
                (editData.password.length < 6 || editData.password.length > 12) && (
                  <div className="text-danger small mt-1">
                    Password must be between 6 and 12 characters
                  </div>
                )}
            </div>

            {/* Additional Academic Information */}
            <div className="col-12">
              <h6 className="border-bottom pb-2">Additional Academic Information</h6>
            </div>
            <div className="col-md-12">
              <CFormLabel>Documents Status</CFormLabel>
              <CFormSelect
                value={editData.documentsComplete}
                onChange={(e) =>
                  setEditData((prev) => ({ ...prev, documentsComplete: e.target.value }))
                }
                required
              >
                <option value="">Select Status</option>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
              </CFormSelect>
            </div>
            <div className="col-md-12">
              <CFormLabel>Remarks</CFormLabel>
              <CFormInput
                as="textarea"
                rows={3}
                value={editData.remarks}
                onChange={(e) => setEditData((prev) => ({ ...prev, remarks: e.target.value }))}
              />
            </div>

            <div className="col-12 mt-4">
              <div className="d-flex justify-content-end gap-2">
                <CButton color="secondary" onClick={onClose}>
                  Cancel
                </CButton>
                <CButton color="primary" type="submit" disabled={loading}>
                  {loading ? <CSpinner size="sm" /> : 'Save Changes'}
                </CButton>
              </div>
            </div>
          </div>
        </CForm>
      </CModalBody>
    </CModal>
  )
}

EditStudentModal.propTypes = {
  student: PropTypes.object.isRequired,
  onClose: PropTypes.func.isRequired,
  onUpdate: PropTypes.func.isRequired,
  options: PropTypes.object.isRequired,
  getAuthHeaders: PropTypes.func.isRequired,
}

const StudentSearch = () => {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState({
    fullName: '',
    rollNumber: '',
    universityRollNumber: '',
    branch_id: '',
    year_id: '',
    division_id: '',
    batch_id: '',
  })
  const [options, setOptions] = useState({
    branches: [],
    years: [],
    divisions: [],
    batches: [],
  })
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    pageSize: 10,
    total: 0,
  })
  const [deleteModal, setDeleteModal] = useState({
    show: false,
    studentId: null,
    studentName: '',
  })
  const [hasSearched, setHasSearched] = useState(false)
  const [viewModal, setViewModal] = useState({
    show: false,
    student: null,
  })
  const [editModal, setEditModal] = useState({ show: false, student: null })

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token')?.trim()
    if (!token) {
      toast.error('Authentication token missing. Please login again.')
      return null
    }
    return {
      headers: {
        'x-auth-token': token.replace(/[\r\n]+/g, ''),
        'Content-Type': 'application/json',
      },
    }
  }

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const headers = getAuthHeaders()
        if (!headers) return

        const [branchesRes, yearsRes, divisionsRes, batchesRes] = await Promise.all([
          axios.get('http://localhost:5000/api/branches', headers),
          axios.get('http://localhost:5000/api/years', headers),
          axios.get('http://localhost:5000/api/divisions', headers),
          axios.get('http://localhost:5000/api/batches', headers),
        ])

        setOptions({
          branches: branchesRes.data.map((b) => ({ value: b._id, label: b.name })),
          years: yearsRes.data.map((y) => ({ value: y._id, label: y.name })),
          divisions: divisionsRes.data.map((d) => ({ value: d._id, label: d.name })),
          batches: batchesRes.data.map((b) => ({ value: b._id, label: b.name })),
        })
      } catch (error) {
        console.error('Error fetching options:', error)
        toast.error('Failed to load options. Please try refreshing the page.')
      }
    }

    fetchOptions()
  }, [])

  const performSearch = useCallback(
    async (page = 1) => {
      setLoading(true)
      try {
        const headers = getAuthHeaders()
        if (!headers) return

        const queryParams = new URLSearchParams()
        // Add all filter parameters
        Object.entries(filters).forEach(([key, value]) => {
          if (value) {
            // Handle text fields for partial matching
            if (['fullName', 'rollNumber', 'universityRollNumber'].includes(key)) {
              queryParams.append(key, value.toString())
            } else {
              // For dropdown selections (branch, year, division, batch)
              queryParams.append(key, value)
            }
          }
        })
        queryParams.append('page', page)
        queryParams.append('limit', pagination.pageSize)

        const response = await axios.get(
          `http://localhost:5000/api/student-registration/search?${queryParams}`,
          headers,
        )

        if (response.data && response.data.students) {
          // Apply client-side filtering for partial matches on all text fields
          const filteredStudents = response.data.students.filter((student) => {
            const matchesName =
              !filters.fullName ||
              student.fullName.toLowerCase().includes(filters.fullName.toLowerCase())

            const matchesRoll =
              !filters.rollNumber ||
              student.rollNumber.toLowerCase().includes(filters.rollNumber.toLowerCase())

            const matchesURN =
              !filters.universityRollNumber ||
              student.universityRollNumber
                .toLowerCase()
                .includes(filters.universityRollNumber.toLowerCase())

            // For dropdown fields, we use exact matching
            const matchesBranch = !filters.branch_id || student.branch_id?._id === filters.branch_id

            const matchesYear = !filters.year_id || student.year_id?._id === filters.year_id

            const matchesDivision =
              !filters.division_id || student.division_id?._id === filters.division_id

            const matchesBatch = !filters.batch_id || student.batch_id?._id === filters.batch_id

            return (
              matchesName &&
              matchesRoll &&
              matchesURN &&
              matchesBranch &&
              matchesYear &&
              matchesDivision &&
              matchesBatch
            )
          })

          setStudents(filteredStudents)
          setPagination({
            currentPage: response.data.page || 1,
            totalPages: response.data.totalPages || 1,
            pageSize: pagination.pageSize,
            total: filteredStudents.length,
          })
          setHasSearched(true)
        }
      } catch (error) {
        console.error('Error searching students:', error)
        toast.error('Failed to search students')
      } finally {
        setLoading(false)
      }
    },
    [filters, pagination.pageSize],
  )

  // Add debounced search for better performance with text inputs
  useEffect(() => {
    const timer = setTimeout(() => {
      if (hasAnyFilters()) {
        performSearch(1)
      }
    }, 300) // 300ms delay

    return () => clearTimeout(timer)
  }, [filters, performSearch])

  // Modify handleFilterChange to trigger search on input change
  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  // Update handleSearch to prevent default form submission
  const handleSearch = (e) => {
    e.preventDefault()
    if (!hasAnyFilters()) {
      toast.warning('Please enter at least one search criteria')
      return
    }
    performSearch(1)
  }

  const handlePageChange = (page) => {
    performSearch(page)
  }

  const hasAnyFilters = () => {
    return Object.values(filters).some((value) => value && value.trim() !== '')
  }

  const handleReset = () => {
    setFilters({
      fullName: '',
      rollNumber: '',
      universityRollNumber: '',
      branch_id: '',
      year_id: '',
      division_id: '',
      batch_id: '',
    })
    setStudents([])
    setHasSearched(false)
  }

  const handleDelete = async (studentId) => {
    try {
      const headers = getAuthHeaders()
      if (!headers) return

      await axios.delete(`http://localhost:5000/api/student-registration/${studentId}`, headers)

      toast.success('Student deleted successfully')
      // Refresh the search results
      performSearch(pagination.currentPage)
      setDeleteModal({ show: false, studentId: null, studentName: '' })
    } catch (error) {
      console.error('Error deleting student:', error)
      toast.error('Failed to delete student')
    }
  }
  const handleUpdateStudent = (updatedStudent) => {
    setStudents(students.map((s) => (s._id === updatedStudent._id ? updatedStudent : s)))
    performSearch(pagination.currentPage)
  }

  const ListView = () => (
    <CTable className="mt-4" hover responsive>
      <CTableHead>
        <CTableRow>
          <CTableHeaderCell>Full Name</CTableHeaderCell>
          <CTableHeaderCell>Roll Number</CTableHeaderCell>
          <CTableHeaderCell>URN</CTableHeaderCell>
          <CTableHeaderCell>Branch</CTableHeaderCell>
          <CTableHeaderCell>Year</CTableHeaderCell>
          <CTableHeaderCell>Division</CTableHeaderCell>
          <CTableHeaderCell>Batch</CTableHeaderCell>
          <CTableHeaderCell>Actions</CTableHeaderCell>
        </CTableRow>
      </CTableHead>
      <CTableBody>
        {students.map((student) => (
          <CTableRow key={student._id}>
            <CTableDataCell>{student.fullName}</CTableDataCell>
            <CTableDataCell>{student.rollNumber}</CTableDataCell>
            <CTableDataCell>{student.universityRollNumber}</CTableDataCell>
            <CTableDataCell>{student.branch_id?.name || 'N/A'}</CTableDataCell>
            <CTableDataCell>{student.year_id?.name || 'N/A'}</CTableDataCell>
            <CTableDataCell>{student.division_id?.name || 'N/A'}</CTableDataCell>
            <CTableDataCell>{student.batch_id?.name || 'N/A'}</CTableDataCell>
            <CTableDataCell className="text-center">
              <CButton
                color="warning"
                size="sm"
                className="me-2"
                onClick={() => setViewModal({ show: true, student })}
              >
                View
              </CButton>
              <CButton
                color="info"
                size="sm"
                className="me-2"
                onClick={() => setEditModal({ show: true, student })}
              >
                Edit
              </CButton>
              <CButton
                color="danger"
                size="sm"
                onClick={() =>
                  setDeleteModal({
                    show: true,
                    studentId: student._id,
                    studentName: student.fullName,
                  })
                }
              >
                Delete
              </CButton>
            </CTableDataCell>
          </CTableRow>
        ))}
      </CTableBody>
    </CTable>
  )

  return (
    <CCard>
      <CCardHeader>
        <h5>Student Search</h5>
      </CCardHeader>
      <CCardBody>
        <CForm onSubmit={handleSearch}>
          <div className="row g-3">
            <div className="col-md-4">
              <CFormLabel>Full Name</CFormLabel>
              <CFormInput
                value={filters.fullName}
                onChange={(e) => handleFilterChange('fullName', e.target.value)}
              />
            </div>
            <div className="col-md-4">
              <CFormLabel>Roll Number</CFormLabel>
              <CFormInput
                value={filters.rollNumber}
                onChange={(e) => handleFilterChange('rollNumber', e.target.value)}
                placeholder="Enter roll number"
              />
            </div>
            <div className="col-md-4">
              <CFormLabel>University Roll Number</CFormLabel>
              <CFormInput
                value={filters.universityRollNumber}
                onChange={(e) => handleFilterChange('universityRollNumber', e.target.value)}
                placeholder="Enter university roll number"
              />
            </div>
            <div className="col-md-4">
              <CFormLabel>Branch</CFormLabel>
              <CFormSelect
                value={filters.branch_id}
                onChange={(e) => handleFilterChange('branch_id', e.target.value)}
              >
                <option value="">Select Branch</option>
                {options.branches.map((branch) => (
                  <option key={branch.value} value={branch.value}>
                    {branch.label}
                  </option>
                ))}
              </CFormSelect>
            </div>
            <div className="col-md-4">
              <CFormLabel>Year</CFormLabel>
              <CFormSelect
                value={filters.year_id}
                onChange={(e) => handleFilterChange('year_id', e.target.value)}
              >
                <option value="">Select Year</option>
                {options.years.map((year) => (
                  <option key={year.value} value={year.value}>
                    {year.label}
                  </option>
                ))}
              </CFormSelect>
            </div>
            <div className="col-md-4">
              <CFormLabel>Division</CFormLabel>
              <CFormSelect
                value={filters.division_id}
                onChange={(e) => handleFilterChange('division_id', e.target.value)}
              >
                <option value="">Select Division</option>
                {options.divisions.map((division) => (
                  <option key={division.value} value={division.value}>
                    {division.label}
                  </option>
                ))}
              </CFormSelect>
            </div>
            <div className="col-md-4">
              <CFormLabel>Batch</CFormLabel>
              <CFormSelect
                value={filters.batch_id}
                onChange={(e) => handleFilterChange('batch_id', e.target.value)}
              >
                <option value="">Select Batch</option>
                {options.batches.map((batch) => (
                  <option key={batch.value} value={batch.value}>
                    {batch.label}
                  </option>
                ))}
              </CFormSelect>
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-3">
            <CButton type="submit" color="primary">
              Search
            </CButton>
            <CButton type="button" color="secondary" onClick={handleReset}>
              Reset
            </CButton>
          </div>
        </CForm>

        {loading ? (
          <div className="text-center mt-4">
            <CSpinner />
          </div>
        ) : (
          <>
            {hasSearched && (
              <>
                {students.length === 0 ? (
                  <div className="text-center mt-4">
                    <p>No students found</p>
                  </div>
                ) : (
                  <ListView />
                )}

                {pagination.totalPages > 1 && (
                  <CPagination
                    className="mt-4"
                    activePage={pagination.currentPage}
                    pages={pagination.totalPages}
                    onActivePageChange={handlePageChange}
                  />
                )}
              </>
            )}
          </>
        )}
      </CCardBody>

      {viewModal.show && (
        <StudentDetailsModal
          student={viewModal.student}
          onClose={() => setViewModal({ show: false, student: null })}
        />
      )}

      {editModal.show && (
        <EditStudentModal
          student={editModal.student}
          onClose={() => setEditModal({ show: false, student: null })}
          onUpdate={handleUpdateStudent}
          options={options}
          getAuthHeaders={getAuthHeaders} // Add this line
        />
      )}

      <CModal
        visible={deleteModal.show}
        onClose={() => setDeleteModal({ show: false, studentId: null, studentName: '' })}
      >
        <CModalHeader closeButton>
          <h5>Delete Student</h5>
        </CModalHeader>
        <CModalBody>Are you sure you want to delete {deleteModal.studentName}?</CModalBody>
        <CModalFooter>
          <CButton color="danger" onClick={() => handleDelete(deleteModal.studentId)}>
            Delete
          </CButton>
          <CButton
            color="secondary"
            onClick={() => setDeleteModal({ show: false, studentId: null, studentName: '' })}
          >
            Cancel
          </CButton>
        </CModalFooter>
      </CModal>
    </CCard>
  )
}

export default StudentSearch
