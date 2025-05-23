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
  CFormTextarea,
  CPaginationItem,
  CDropdown,
  CDropdownToggle,
  CFormText,
  CDropdownMenu,
  CDropdownItem,
  CBadge,
} from '@coreui/react'
import { toast } from 'react-toastify'
import Select, { components } from 'react-select'
import { default as ReactSelect } from 'react-select/creatable'
import ExportButtons from './ExportButtons'

const NoOptionsMessage = (props) => {
  return (
    <components.NoOptionsMessage {...props}>
      <span className="custom-css-class">{props.children}</span>
    </components.NoOptionsMessage>
  )
}

NoOptionsMessage.propTypes = {
  children: PropTypes.node.isRequired,
}

const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

const ProgressModal = ({ show, student, onClose, getAuthHeaders, institution }) => {
  const [progressState, setProgressState] = useState({
    dateRange: {
      startDate: '',
      endDate: '',
    },
    loading: false,
    attendanceData: null,
    examCategory: '',
    marksData: null, // State for marks data
    loadingMarks: false, // State for marks loading
    hasSearched: false,
  })

  const [examCategories, setExamCategories] = useState([])

  useEffect(() => {
    const fetchExamCategories = async () => {
      try {
        const headers = getAuthHeaders()
        if (!headers) return

        const response = await axios.get('/api/examcategory', headers)
        setExamCategories(response.data)
      } catch (error) {
        console.error('Error fetching exam categories:', error)
        toast.error('Failed to load exam categories')
      }
    }

    if (show) {
      fetchExamCategories()
    }
  }, [show])

  if (!student) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (!progressState.dateRange.startDate || !progressState.dateRange.endDate) {
        toast.error('Please select both start and end dates')
        return
      }

      setProgressState((prev) => ({ ...prev, loading: true }))
      const headers = getAuthHeaders()
      if (!headers) return

      const response = await axios.get('/api/attendance/student-report', {
        ...headers,
        params: {
          startDate: progressState.dateRange.startDate,
          endDate: progressState.dateRange.endDate,
          student_id: student._id,
          branch_id: student.branch_id._id,
          year_id: student.year_id._id,
          division_id: student.division_id._id,
        },
      })

      console.log('Attendance response:', response.data)
      setProgressState((prev) => ({
        ...prev,
        attendanceData: response.data,
        loading: false,
      }))
    } catch (error) {
      console.error('Error fetching attendance:', error)
      toast.error('Failed to fetch attendance data')
      setProgressState((prev) => ({ ...prev, loading: false }))
    }
  }

  const handleExamCategorySearch = async () => {
    try {
      if (!progressState.examCategory) {
        toast.error('Please select an exam category')
        return
      }

      setProgressState((prev) => ({
        ...prev,
        loadingMarks: true,
        hasSearched: true,
      }))

      const headers = getAuthHeaders()
      if (!headers) return

      // Explicitly log what we're sending to debug
      console.log('Fetching marks with params:', {
        examcategory: progressState.examCategory,
        branch: student.branch_id._id,
        year: student.year_id._id,
        division: student.division_id._id,
        student_id: student._id,
      })

      const response = await axios.get('/api/marks/subject', {
        ...headers,
        params: {
          examcategory: progressState.examCategory,
          branch: student.branch_id._id,
          year: student.year_id._id,
          division: student.division_id._id,
          student_id: student._id,
        },
      })

      console.log('Full marks response:', response)

      // Check if we actually got valid marks data or just placeholders
      if (response.data && response.data.length > 0) {
        const isEmptyPlaceholderData =
          response.data.length === 1 &&
          response.data[0].subject_name === 'Unknown Subject' &&
          (!response.data[0].theory.marks || response.data[0].theory.marks === '') &&
          (!response.data[0].practical.marks || response.data[0].practical.marks === '') &&
          (!response.data[0].assignment.marks || response.data[0].assignment.marks === '')

        if (isEmptyPlaceholderData) {
          toast.info('No marks data found for this exam category')
        }

        setProgressState((prev) => ({
          ...prev,
          marksData: response.data,
          loadingMarks: false,
          hasAnyMarksData: !isEmptyPlaceholderData,
        }))
      } else {
        toast.info('No marks data found for this exam category')
        setProgressState((prev) => ({
          ...prev,
          marksData: [],
          loadingMarks: false,
          hasAnyMarksData: false,
        }))
      }
    } catch (error) {
      console.error('Error fetching marks:', error)
      toast.error('Failed to fetch marks data')
      setProgressState((prev) => ({
        ...prev,
        loadingMarks: false,
      }))
    }
  }

  const prepareExcelData = () => {
    const data = []
    data.push(['Personal Details'])
    data.push([
      `Full Name: ${student.fullName}`,
      `Roll Number: ${student.rollNumber}`,
      `Branch: ${student.branch_id?.name}`,
    ])
    data.push([
      `Year: ${student.year_id?.name}`,
      `Division: ${student.division_id?.name}`,
      `Batch: ${student.batch_id?.name}`,
    ])
    data.push([`Mentor: ${student.mentor_id?.name || 'Not Assigned'}`])

    if (
      progressState.attendanceData &&
      progressState.attendanceData.students &&
      progressState.attendanceData.students[0]
    ) {
      data.push(['Attendance Report'])
      data.push([
        `${formatDate(progressState.dateRange.startDate)} - ${formatDate(progressState.dateRange.endDate)}`,
      ])
      data.push(['Subject', 'Total Classes', 'Present', 'Percentage'])

      const attendanceRows = Object.entries(
        progressState.attendanceData.students[0].subjects || {},
      ).map(([subject, records]) => [
        subject,
        records.total,
        records.present,
        `${records.percentage}%`,
      ])
      data.push(...attendanceRows)
    }

    if (progressState.marksData && progressState.hasSearched) {
      data.push(['Marks Report'])
      data.push([
        examCategories.find((cat) => cat._id === progressState.examCategory)?.category ||
          'Selected Exam',
      ])

      if (progressState.marksData.length === 0) {
        data.push(['No marks data found for this exam category'])
      } else {
        data.push(['Subject', 'Theory', 'Practical', 'Assignment', 'Total'])

        const marksRows = progressState.marksData.map((mark) => [
          mark.subject_name,
          mark.theory?.isAbsent ? 'Absent' : mark.theory?.marks || '',
          mark.practical?.isAbsent ? 'Absent' : mark.practical?.marks || '',
          mark.assignment?.isAbsent ? 'Absent' : mark.assignment?.marks || '',
          mark.theory?.isAbsent && mark.practical?.isAbsent && mark.assignment?.isAbsent
            ? 'Absent'
            : mark.total_marks || '0',
        ])
        data.push(...marksRows)
      }
    }

    return data
  }

  return (
    <CModal visible={show} onClose={onClose} size="xl">
      <CModalHeader closeButton>
        <h5>Student Progress - {student.fullName}</h5>
      </CModalHeader>
      <CModalBody>
        <div className="d-print-none">
          <div className="mb-4">
            <h6 className="border-bottom pb-2">Attendance Report</h6>
            <CForm onSubmit={handleSubmit} className="row g-3 mt-2">
              <div className="col-md-5">
                <CFormLabel>From Date</CFormLabel>
                <CFormInput
                  type="date"
                  value={progressState.dateRange.startDate}
                  onChange={(e) =>
                    setProgressState((prev) => ({
                      ...prev,
                      dateRange: { ...prev.dateRange, startDate: e.target.value },
                    }))
                  }
                  required
                />
              </div>
              <div className="col-md-5">
                <CFormLabel>To Date</CFormLabel>
                <CFormInput
                  type="date"
                  value={progressState.dateRange.endDate}
                  onChange={(e) =>
                    setProgressState((prev) => ({
                      ...prev,
                      dateRange: { ...prev.dateRange, endDate: e.target.value },
                    }))
                  }
                  required
                />
              </div>
              <div className="col-md-2 d-flex align-items-end">
                <CButton type="submit" color="primary" className="w-100">
                  {progressState.loading ? <CSpinner size="sm" /> : 'Submit'}
                </CButton>
              </div>
            </CForm>
          </div>

          <div className="mb-4">
            <h6 className="border-bottom pb-2">Marks Report</h6>
            <div className="row g-3 mt-2">
              <div className="col-md-6">
                <CFormLabel>Exam Category</CFormLabel>
                <div className="d-flex gap-2">
                  <CFormSelect
                    value={progressState.examCategory}
                    onChange={(e) =>
                      setProgressState((prev) => ({ ...prev, examCategory: e.target.value }))
                    }
                  >
                    <option value="">Select Exam Category</option>
                    {examCategories.map((category) => (
                      <option key={category._id} value={category._id}>
                        {category.category}
                      </option>
                    ))}
                  </CFormSelect>
                  <CButton
                    color="primary"
                    onClick={handleExamCategorySearch}
                    disabled={progressState.loadingMarks}
                  >
                    {progressState.loadingMarks ? <CSpinner size="sm" /> : 'Search'}
                  </CButton>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div id="progress-report-content">
          <div className="text-center mb-4">
            {institution && (
              <>
                <h5 className="mb-1 fw-bold text-primary">{institution.college_name}</h5>
                <p className="small text-muted mb-3">{institution.college_address}</p>
              </>
            )}
            <h3 className="small mb-1 fw-bold">STUDENT PROGRESS REPORT</h3>
          </div>

          <div className="mb-4">
            <h6 className="border-bottom pb-2 fw-bold">Personal Details</h6>
            <div className="row g-3 mt-2">
              <div className="col-md-4">
                <strong>Full Name:</strong> {student.fullName}
              </div>
              <div className="col-md-4">
                <strong>Roll Number:</strong> {student.rollNumber}
              </div>
              <div className="col-md-4">
                <strong>Branch:</strong> {student.branch_id?.name}
              </div>
              <div className="col-md-4">
                <strong>Year:</strong> {student.year_id?.name}
              </div>
              <div className="col-md-4">
                <strong>Division:</strong> {student.division_id?.name}
              </div>
              <div className="col-md-4">
                <strong>Batch:</strong> {student.batch_id?.name}
              </div>
              <div className="col-md-4">
                <strong>Mentor:</strong> {student.mentor_id?.name || 'Not Assigned'}
              </div>
            </div>
          </div>

          {progressState.attendanceData &&
            progressState.attendanceData.students &&
            progressState.attendanceData.students[0] && (
              <div className="attendance-results mb-4">
                <h6 className="border-bottom pb-2 fw-bold">
                  Attendance Report ({formatDate(progressState.dateRange.startDate)} -{' '}
                  {formatDate(progressState.dateRange.endDate)})
                </h6>
                <div className="table-responsive">
                  <table className="table table-bordered">
                    <thead>
                      <tr>
                        <th>Subject</th>
                        <th>Total Classes</th>
                        <th>Present</th>
                        <th>Percentage</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(progressState.attendanceData.students[0].subjects || {}).map(
                        ([subject, data], index) => (
                          <tr key={`attendance-${index}-${subject}`}>
                            <td>{subject}</td>
                            <td>{data.total}</td>
                            <td>{data.present}</td>
                            <td>{data.percentage ? `${data.percentage}%` : '0%'}</td>
                          </tr>
                        ),
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

          {progressState.marksData && progressState.hasSearched && (
            <div className="marks-results">
              <h6 className="border-bottom pb-2 fw-bold">
                Marks Report (
                {examCategories.find((cat) => cat._id === progressState.examCategory)?.category ||
                  'Selected Exam'}
                )
              </h6>
              {progressState.marksData.length === 0 ? (
                <div className="alert alert-info">No marks data found for this exam category.</div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-bordered">
                    <thead>
                      <tr>
                        <th>Subject</th>
                        <th>Theory</th>
                        <th>Practical</th>
                        <th>Assignment</th>
                        <th>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {progressState.marksData.map((mark, index) => (
                        <tr key={`marks-${index}-${mark.subject_id}`}>
                          <td>{mark.subject_name}</td>
                          <td>{mark.theory?.isAbsent ? 'Absent' : mark.theory?.marks || ''}</td>
                          <td>
                            {mark.practical?.isAbsent ? 'Absent' : mark.practical?.marks || ''}
                          </td>
                          <td>
                            {mark.assignment?.isAbsent ? 'Absent' : mark.assignment?.marks || ''}
                          </td>
                          <td className="fw-bold">
                            {mark.theory?.isAbsent &&
                            mark.practical?.isAbsent &&
                            mark.assignment?.isAbsent
                              ? 'Absent'
                              : mark.total_marks || '0'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </CModalBody>
      <CModalFooter className="d-print-none">
        {(progressState.attendanceData || progressState.marksData) && (
          <div className="me-auto">
            <ExportButtons
              elementId="progress-report-content"
              filename={`progress_report_${student?.rollNumber}`}
              reportTitle="STUDENT PROGRESS REPORT"
              excelData={prepareExcelData()}
              institution={institution}
            />
          </div>
        )}
        <CButton color="secondary" onClick={onClose}>
          Close
        </CButton>
      </CModalFooter>
    </CModal>
  )
}

ProgressModal.propTypes = {
  show: PropTypes.bool.isRequired,
  student: PropTypes.shape({
    _id: PropTypes.string.isRequired,
    fullName: PropTypes.string.isRequired,
    rollNumber: PropTypes.string.isRequired,
    branch_id: PropTypes.shape({
      _id: PropTypes.string.isRequired,
      name: PropTypes.string.isRequired,
    }).isRequired,
    year_id: PropTypes.shape({
      _id: PropTypes.string.isRequired,
      name: PropTypes.string.isRequired,
    }).isRequired,
    division_id: PropTypes.shape({
      _id: PropTypes.string.isRequired,
      name: PropTypes.string.isRequired,
    }).isRequired,
    batch_id: PropTypes.shape({
      _id: PropTypes.string.isRequired,
      name: PropTypes.string.isRequired,
    }).isRequired,
    mentor_id: PropTypes.shape({
      _id: PropTypes.string.isRequired,
      name: PropTypes.string.isRequired,
    }),
    subjects: PropTypes.shape({
      main: PropTypes.arrayOf(
        PropTypes.shape({
          subject_id: PropTypes.string.isRequired,
          subject_name: PropTypes.string.isRequired,
        }),
      ),
      elective: PropTypes.arrayOf(
        PropTypes.shape({
          subject_id: PropTypes.string.isRequired,
          subject_name: PropTypes.string.isRequired,
        }),
      ),
    }),
  }).isRequired,
  onClose: PropTypes.func.isRequired,
  getAuthHeaders: PropTypes.func.isRequired,
  institution: PropTypes.object,
}

const StudentDetailsModal = ({ student, onClose }) => {
  if (!student) return null

  const displayArray = (arr) => (Array.isArray(arr) && arr.length > 0 ? arr.join(', ') : 'None')

  const SubSection = ({ title, children }) => (
    <>
      <div className="col-12">
        <h6 className="border-bottom pb-2 mt-3">{title}</h6>
      </div>
      <div className="row g-3">{children}</div>
    </>
  )

  SubSection.propTypes = {
    title: PropTypes.string.isRequired,
    children: PropTypes.node.isRequired,
  }

  const DetailField = ({ label, value, isDate, col = "col-md-4" }) => (
    <div className={`${col} mb-2`}>
      <div className="d-flex">
        <strong className="me-2">{label}:</strong>
        <span>
          {isDate
            ? value
              ? formatDate(value)
              : 'Not provided'
            : value || value === 0
              ? value
              : 'Not provided'}
        </span>
      </div>
    </div>
  )

  DetailField.propTypes = {
    label: PropTypes.string.isRequired,
    value: PropTypes.any,
    isDate: PropTypes.bool,
    col: PropTypes.string,
  }

  DetailField.defaultProps = {
    isDate: false,
    col: "col-md-4"
  }

  const getMentorDisplayName = (mentor) => {
    if (!mentor) return 'Not assigned'
    const mentorName =
      mentor.fullName || mentor.name || `${mentor.firstName || ''} ${mentor.surName || ''}`.trim()
    return mentorName || 'Not assigned'
  }

  return (
    <CModal visible={true} onClose={onClose} size="xl">
      <CModalHeader closeButton>
        <h5>Student Details</h5>
      </CModalHeader>
      <CModalBody>
        <div className="row">
          <SubSection title="Personal Information">
            <DetailField label="First Name" value={student.firstName} />
            <DetailField label="Surname" value={student.surName} />
            <DetailField label="Full Name" value={student.fullName} />
            <DetailField label="Father's Name" value={student.fatherName} />
            <DetailField label="Mother's Name" value={student.motherName} />
            <DetailField label="Date of Birth" value={student.dob} isDate={true} />
            <DetailField label="Gender" value={student.gender} />
            <DetailField label="Age" value={student.age} />
          </SubSection>

          <SubSection title="Additional Details">
            <DetailField label="Place of Birth" value={student.placeOfBirth} />
            <DetailField label="Mother Tongue" value={student.motherTongue} />
            <DetailField label="Blood Group" value={student.bloodGroup} />
            <DetailField label="Nationality" value={student.nationality} />
            <DetailField label="Religion" value={student.religion} />
            <DetailField label="Caste" value={student.caste} />
            <DetailField label="Category" value={student.category} />
          </SubSection>

          <SubSection title="Identity Information">
            <DetailField label="Aadhar Number" value={student.aadharNumber} />
            <DetailField label="PAN Number" value={student.panNumber} />
          </SubSection>

          <SubSection title="Contact Information">
            <DetailField label="Mobile Number" value={student.mobileNumber} />
            <DetailField label="Alternate Numbers" value={displayArray(student.alternateNumbers)} />
            <DetailField label="Father's Numbers" value={displayArray(student.fatherNumbers)} />
            <DetailField label="Mother's Numbers" value={displayArray(student.motherNumbers)} />
            <DetailField label="Alternate Emails" value={displayArray(student.alternateEmails)} />
            <DetailField label="SMS Numbers" value={displayArray(student.smsNumbers)} />
            <DetailField label="Father's Occupation" value={student.fatherOccupation} />
            <DetailField label="Mother's Occupation" value={student.motherOccupation} />
            <DetailField
              label="Family Annual Income"
              value={student.familyAnnualIncome ? `₹${student.familyAnnualIncome}` : ''}
            />
          </SubSection>

          <SubSection title="Address Information">
            <div className="col-md-6 mb-3">
              <strong>Permanent Address:</strong>
              <div className="mt-2">
                <textarea
                  className="form-control"
                  rows="3"
                  value={student.permanentAddress || 'Not provided'}
                  readOnly
                />
              </div>
            </div>
            <div className="col-md-6 mb-3">
              <strong>Temporary Address:</strong>
              <div className="mt-2">
                <textarea
                  className="form-control"
                  rows="3"
                  value={student.temporaryAddress || 'Not provided'}
                  readOnly
                />
              </div>
            </div>
          </SubSection>

          <SubSection title="Academic Information">
            <DetailField label="Roll Number" value={student.rollNumber} />
            <DetailField label="University Roll Number" value={student.universityRollNumber} />
            <DetailField label="University Additional Number" value={student.universityAdditionalNumber} />
            <DetailField label="Branch" value={student.branch_id?.name} />
            <DetailField label="Year" value={student.year_id?.name} />
            <DetailField label="Division" value={student.division_id?.name} />
            <DetailField label="Batch" value={student.batch_id?.name} />
          </SubSection>

          <SubSection title="Subject Information">
            <div className="col-md-6 mb-3">
              <strong>Main Subjects:</strong>
              <div className="mt-1">
                {student.subjects?.main && student.subjects.main.length > 0 ? (
                  <ul className="list-unstyled mb-0">
                    {student.subjects.main.map((subject, index) => (
                      <li key={`main-${index}`}>• {subject.subject_name}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted mb-0">No main subjects assigned</p>
                )}
              </div>
            </div>
            <div className="col-md-6 mb-3">
              <strong>Elective Subjects:</strong>
              <div className="mt-1">
                {student.subjects?.elective && student.subjects.elective.length > 0 ? (
                  <ul className="list-unstyled mb-0">
                    {student.subjects.elective.map((subject, index) => (
                      <li key={`elective-${index}`}>• {subject.subject_name}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted mb-0">No elective subjects assigned</p>
                )}
              </div>
            </div>
          </SubSection>

          <SubSection title="Authentication & System Information">
            <DetailField label="Email" value={student.email} />
            <DetailField label="Designation" value={student.designation_id?.name} />
            <DetailField label="Documents Status" value={student.documentsComplete} />
            <DetailField label="Mentor Faculty" value={getMentorDisplayName(student.mentor_id)} />
          </SubSection>

          {student.remarks && (
            <SubSection title="Additional Notes">
              <div className="col-12 mb-3">
                <strong>Remarks:</strong>
                <div className="mt-1 border p-2 rounded">{student.remarks}</div>
              </div>
            </SubSection>
          )}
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
  const categories = [
    { value: 'General', label: 'General' },
    { value: 'OBC', label: 'OBC' },
    { value: 'SC', label: 'SC' },
    { value: 'ST', label: 'ST' },
    { value: 'IA', label: 'I A' },
    { value: 'IB', label: 'I B' },
    { value: 'IIA', label: 'II A' },
    { value: 'IIB', label: 'II B' },
    { value: 'IIIA', label: 'III A' },
    { value: 'IIIB', label: 'III B' },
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

  const [availableSubjects, setAvailableSubjects] = useState({
    main: [],
    elective: [],
  })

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
    nationality: student.nationality || '',
    religion: student.religion || '',
    caste: student.caste || '',
    category: student.category || '',
    aadharNumber: student.aadharNumber || '',
    panNumber: student.panNumber || '',
    mobileNumber: student.mobileNumber || '',
    alternateNumbers: student.alternateNumbers || [],
    smsNumbers: Array.isArray(student.smsNumbers)
      ? student.smsNumbers.map((num) => num.toString())
      : student.mobileNumber
        ? [student.mobileNumber.toString()]
        : [],
    fatherNumbers: student.fatherNumbers || [],
    motherNumbers: student.motherNumbers || [],
    email: student.email || '',
    alternateEmails: student.alternateEmails || [],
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
    password: '',
    subjects: {
      main: student.subjects?.main || [],
      elective: student.subjects?.elective || [],
    },
  })

  const [loading, setLoading] = useState(false)
  const [mentors, setMentors] = useState([])
  const [showPassword, setShowPassword] = useState(false)
  const [isPasswordTouched, setIsPasswordTouched] = useState(false)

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

  const [subjectOptions, setSubjectOptions] = useState({
    main: [],
    elective: [],
  })

  const [selectedSubjects, setSelectedSubjects] = useState({
    main:
      student.subjects?.main?.map((sub) => ({
        value: sub.subject_id,
        label: sub.subject_name,
      })) || [],
    elective:
      student.subjects?.elective?.map((sub) => ({
        value: sub.subject_id,
        label: sub.subject_name,
      })) || [],
  })

  const [selectedEmails, setSelectedEmails] = useState([])
  const [emailInput, setEmailInput] = useState('')

  useEffect(() => {
    const fetchMentors = async () => {
      try {
        const response = await axios.get('/api/faculty', getAuthHeaders())
        setMentors(response.data)
      } catch (error) {
        console.error('Error fetching mentors:', error)
        toast.error('Failed to load mentors')
      }
    }
    fetchMentors()
  }, [])

  // Update useEffect for fetching subjects
  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        if (!student.branch_id?._id) {
          setSubjectOptions({
            main: [],
            elective: [],
          })
          return
        }

        const response = await axios.get(
          `/api/subjects?branchId=${student.branch_id._id}`,
          getAuthHeaders(),
        )
        const subjects = response.data

        const mainSubjects = subjects
          .filter((s) => s.type === 'main')
          .map((s) => ({
            value: s._id,
            label: s.name,
          }))

        const electiveSubjects = subjects
          .filter((s) => s.type === 'elective')
          .map((s) => ({
            value: s._id,
            label: s.name,
          }))

        setSubjectOptions({
          main: mainSubjects,
          elective: electiveSubjects,
        })

        // Set initial selected subjects
        if (student.subjects) {
          setSelectedSubjects({
            main: student.subjects.main.map((s) => ({
              value: s.subject_id,
              label: s.subject_name,
            })),
            elective: student.subjects.elective.map((s) => ({
              value: s.subject_id,
              label: s.subject_name,
            })),
          })
        }
      } catch (error) {
        console.error('Error fetching subjects:', error)
        toast.error('Failed to load subjects')
      }
    }

    fetchSubjects()
  }, [student.branch_id?._id])

  const handleSubjectChange = (type, selected) => {
    setSelectedSubjects((prev) => ({
      ...prev,
      [type]: selected || [],
    }))

    setEditData((prev) => ({
      ...prev,
      subjects: {
        ...prev.subjects,
        [type]: (selected || []).map((option) => ({
          subject_id: option.value,
          subject_name: option.label,
        })),
      },
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const subject_ids = [
        ...selectedSubjects.main.map((subject) => subject.value),
        ...selectedSubjects.elective.map((subject) => subject.value),
      ]

      const updateData = {
        ...editData,
        smsNumbers: Array.isArray(editData.smsNumbers)
          ? editData.smsNumbers.map((num) => num.toString())
          : editData.mobileNumber
            ? [editData.mobileNumber.toString()]
            : [],
        subject_ids: subject_ids,
        email: editData.email,
      }

      delete updateData.subjects

      if (updateData.password === '********' || !updateData.password) {
        delete updateData.password
      } else if (updateData.password) {
        if (updateData.password.length < 6 || updateData.password.length > 12) {
          toast.error('Password must be between 6 and 12 characters')
          setLoading(false)
          return
        }
      }

      Object.keys(updateData).forEach((key) => {
        if (updateData[key] === '' || updateData[key] === undefined) {
          delete updateData[key]
        }
      })

      const response = await axios.put(`/api/students/${student._id}`, updateData, getAuthHeaders())

      toast.success('Student updated successfully')
      onUpdate(response.data)
      onClose()
    } catch (error) {
      console.error('Update error:', error)
      const errorMessage =
        error.response?.data?.details?.map((err) => err.message).join(', ') ||
        error.response?.data?.message ||
        'Failed to update student'
      toast.error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (student.subjects) {
      setSelectedSubjects({
        main:
          student.subjects.main?.map((sub) => ({
            value: sub.subject_id,
            label: sub.subject_name,
          })) || [],
        elective:
          student.subjects.elective?.map((sub) => ({
            value: sub.subject_id,
            label: sub.subject_name,
          })) || [],
      })
    }
  }, [student])

  const handlePhoneNumberChange = (e, field) => {
    let value = e.target.value

    if (field === 'mobileNumber') {
      value = value.trim()
      value = value.startsWith('91') ? value : `91${value}`
      setEditData((prev) => ({
        ...prev,
        [field]: value,
      }))
    } else {
      const numbers = value
        .split(',')
        .map((num) => {
          num = num.trim()
          return num.startsWith('91') ? num : `91${num}`
        })
        .filter((num) => num)

      setEditData((prev) => ({
        ...prev,
        [field]: numbers,
      }))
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
              <CFormLabel>Full Name</CFormLabel>
              <CFormInput
                value={editData.fullName}
                onChange={(e) => setEditData((prev) => ({ ...prev, fullName: e.target.value }))}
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
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </CFormSelect>
            </div>
            <div className="col-md-4">
              <CFormLabel>Age</CFormLabel>
              <CFormInput
                type="number"
                min="0"
                value={editData.age}
                onChange={(e) => setEditData((prev) => ({ ...prev, age: e.target.value }))}
                placeholder="Enter age"
              />
            </div>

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

            <div className="d-flex gap-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>Nationality</CFormLabel>
                <CFormSelect
                  value={editData.nationality}
                  onChange={(e) =>
                    setEditData((prev) => ({ ...prev, nationality: e.target.value }))
                  }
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
                  value={editData.religion}
                  onChange={(e) => setEditData((prev) => ({ ...prev, religion: e.target.value }))}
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
                  value={editData.caste}
                  onChange={(e) => setEditData((prev) => ({ ...prev, caste: e.target.value }))}
                  placeholder="Enter caste"
                />
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Category</CFormLabel>
                <CFormSelect
                  value={editData.category}
                  onChange={(e) => setEditData((prev) => ({ ...prev, category: e.target.value }))}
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
            <div className="col-md-12 mb-3">
              <CFormLabel>Alternate Emails</CFormLabel>
              <Select
                isMulti
                value={editData.alternateEmails.map((email) => ({ value: email, label: email }))}
                onChange={(selected) => {
                  const emails = selected ? selected.map((option) => option.value) : []
                  setEditData((prev) => ({
                    ...prev,
                    alternateEmails: emails,
                  }))
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && emailInput) {
                    const email = emailInput.trim()
                    if (email && !editData.alternateEmails.includes(email)) {
                      setEditData((prev) => ({
                        ...prev,
                        alternateEmails: [...prev.alternateEmails, email],
                      }))
                      setEmailInput('')
                    }
                  }
                }}
                onInputChange={(input) => setEmailInput(input)}
                inputValue={emailInput}
                options={editData.alternateEmails.map((email) => ({ value: email, label: email }))}
                styles={customStyles}
                placeholder="Type email and press Enter..."
                components={{
                  NoOptionsMessage,
                }}
                isClearable
                isSearchable
              />
            </div>

            <div className="col-12">
              <h6 className="border-bottom pb-2">Contact Information</h6>
            </div>
            <div className="col-md-4">
              <CFormLabel>Mobile Number</CFormLabel>
              <CFormInput
                value={editData.mobileNumber}
                onChange={(e) => handlePhoneNumberChange(e, 'mobileNumber')}
                required
              />
            </div>
            <div className="col-md-4">
              <CFormLabel>SMS Numbers</CFormLabel>
              <CFormInput
                value={editData.smsNumbers.join(', ')}
                onChange={(e) => handlePhoneNumberChange(e, 'smsNumbers')}
              />
            </div>
            <div className="col-md-4">
              <CFormLabel>Alternate Numbers</CFormLabel>
              <CFormInput
                value={editData.alternateNumbers.join(', ')}
                onChange={(e) => handlePhoneNumberChange(e, 'alternateNumbers')}
                placeholder="Enter comma-separated numbers"
              />
            </div>
            <div className="col-md-4">
              <CFormLabel>Father&apos;s Numbers</CFormLabel>
              <CFormInput
                value={editData.fatherNumbers.join(', ')}
                onChange={(e) => handlePhoneNumberChange(e, 'fatherNumbers')}
              />
            </div>
            <div className="col-md-4">
              <CFormLabel>Mother&apos;s Numbers</CFormLabel>
              <CFormInput
                value={editData.motherNumbers.join(', ')}
                onChange={(e) => handlePhoneNumberChange(e, 'motherNumbers')}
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

            <div className="col-12">
              <h6 className="border-bottom pb-2">Address Information</h6>
            </div>
            <div className="col-md-6 mb-4">
              <strong>Permanent Address</strong>
              <div className="mt-2">
                <textarea
                  className="form-control"
                  rows="4"
                  value={editData.permanentAddress || 'Not provided'}
                  readOnly
                />
              </div>
            </div>
            <div className="col-md-6 mb-4">
              <strong>Temporary Address</strong>
              <div className="mt-2">
                <textarea
                  className="form-control"
                  rows="4"
                  value={editData.temporaryAddress || 'Not provided'}
                  readOnly
                />
              </div>
            </div>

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

            <div className="col-12">
              <h6 className="border-bottom pb-2">Authentication Details</h6>
            </div>
            <div className="col-md-6">
              <CFormLabel>Email (Login ID)</CFormLabel>
              <CFormInput
                type="email"
                value={editData.email}
                onChange={(e) => setEditData((prev) => ({ ...prev, email: e.target.value }))}
                required
              />
            </div>
            <div className="col-md-6">
              <CFormLabel>Password</CFormLabel>
              <CInputGroup>
                <CFormInput
                  type={showPassword ? 'text' : 'password'}
                  value={editData.password ? editData.password : '********'}
                  onChange={(e) => {
                    const value = e.target.value
                    setEditData((prev) => ({
                      ...prev,
                      password: value === '********' ? '' : value,
                    }))
                    setIsPasswordTouched(true)
                  }}
                  placeholder="Enter new password (6-12 characters) or leave blank"
                  required={false}
                />
                <CButton
                  type="button"
                  color="secondary"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </CButton>
              </CInputGroup>
              {isPasswordTouched && editData.password && editData.password !== '********' && (
                <div
                  className={`text-${
                    editData.password.length >= 6 && editData.password.length <= 12
                      ? 'success'
                      : 'danger'
                  } small mt-1`}
                >
                  {editData.password.length >= 6 && editData.password.length <= 12
                    ? 'Password meets requirements'
                    : 'Password must be between 6 and 12 characters'}
                </div>
              )}
            </div>

            <div className="col-12">
              <h6 className="border-bottom pb-2">Additional Academic Information</h6>
            </div>
            <div className="col-md-4">
              <CFormLabel>Designation *</CFormLabel>
              <CFormSelect
                value={editData.designation_id}
                onChange={(e) => setEditData((prev) => ({ ...prev, designation_id: e.target.value }))}
                required
              >
                <option value="">Select Designation</option>
                {options.designations
                  .filter(d => ['guest', 'student'].includes(d.label.toLowerCase()))
                  .map((designation) => (
                    <option key={designation.value} value={designation.value}>
                      {designation.label}
                    </option>
                  ))}
              </CFormSelect>
            </div>

            <div className="col-md-4">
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
            <div className="col-md-4">
              <CFormLabel>Assign Mentor</CFormLabel>
              <CFormSelect
                name="mentor_id"
                value={editData.mentor_id}
                onChange={(e) => setEditData((prev) => ({ ...prev, mentor_id: e.target.value }))}
              >
                <option value="">Select Mentor</option>
                {mentors.map((mentor) => (
                  <option key={mentor._id} value={mentor._id}>
                    {mentor.fullName || `${mentor.firstName} ${mentor.surName}`.trim()}
                  </option>
                ))}
              </CFormSelect>
            </div>
          </div>

          <div className="col-12">
            <h6 className="border-bottom pb-2">Additional Notes</h6>
          </div>
          <div className="col-12 mb-3">
            <CFormLabel>Remarks</CFormLabel>
            <CFormTextarea
              rows={3}
              value={editData.remarks}
              onChange={(e) => setEditData((prev) => ({ ...prev, remarks: e.target.value }))}
              placeholder="Enter any additional remarks or notes"
            />
          </div>

          <div className="col-12">
            <h6 className="border-bottom pb-2 mt-3">Subject Selection</h6>
          </div>

          <div className="mb-3">
            <CFormLabel>Main Subjects</CFormLabel>
            <Select
              isMulti
              value={selectedSubjects.main}
              onChange={(selected) => handleSubjectChange('main', selected)}
              options={subjectOptions.main}
              isClearable
              placeholder="Select main subjects"
            />
          </div>

          <div className="mb-3">
            <CFormLabel>Elective Subjects</CFormLabel>
            <Select
              isMulti
              value={selectedSubjects.elective}
              onChange={(selected) => handleSubjectChange('elective', selected)}
              options={subjectOptions.elective}
              isClearable
              placeholder="Select elective subjects"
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

const StudentSearch = ({
  customActionButtons,
  hideDefaultButtons,
  hideExportButtons,
  hideExtraButtons,
}) => {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState({
    fullName: '',
    student_id: '', // Added student_id
    rollNumber: '',
    universityRollNumber: '',
    branch_id: '',
    year_id: '',
    division_id: '',
    batch_id: '',
  })
  const [options, setOptions] = useState({
    students: [], // Add students to options
    branches: [],
    years: [],
    divisions: [],
    batches: [],
    designations: [],
  })
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    pageSize: 10, // Changed from 100 to 10 for better pagination
    total: 0,
    pageSizeOptions: [5, 10, 25, 50, 100],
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
  const [isSearchSubmitted, setIsSearchSubmitted] = useState(false)
  const [institution, setInstitution] = useState(null)
  const [allSearchResults, setAllSearchResults] = useState([])
  const [progressModal, setProgressModal] = useState({
    show: false,
    student: null,
    attendanceData: null,
    loading: false,
    dateRange: {
      startDate: '',
      endDate: '',
    },
  })

  const [searchText, setSearchText] = useState('')
  const [filteredOptions, setFilteredOptions] = useState([])

  const handleFullNameSearch = (selected) => {
    console.log('Search selection:', selected)
    setSearchText(selected ? selected.label : '')
    setFilters((prev) => ({
      ...prev,
      fullName: selected ? selected.label : '',
      student_id: selected ? selected.value : '',
    }))
    // Remove automatic search trigger
  }

  const handleInputChange = (inputValue) => {
    console.log('Input change:', inputValue)
    setSearchText(inputValue)
    setFilters((prev) => ({
      ...prev,
      fullName: inputValue,
    }))
  }

  const hasAnyFilters = () => {
    return Object.entries(filters).some(([key, value]) => {
      if (typeof value === 'string') {
        return value.trim() !== ''
      }
      return value !== null && value !== undefined
    })
  }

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

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  const performSearch = useCallback(
    async (page = 1, pageSize = pagination.pageSize, exportAll = false) => {
      setLoading(true)
      try {
        const headers = getAuthHeaders()
        if (!headers) return

        const queryParams = new URLSearchParams()

        if (filters.student_id) {
          queryParams.append('student_id', filters.student_id)
          queryParams.append('page', '1')
          queryParams.append('limit', '1')
        } else {
          Object.entries(filters).forEach(([key, value]) => {
            if (value && key !== 'student_id' && key !== 'fullName') {
              queryParams.append(key, value)
            }
          })

          queryParams.append('page', page)
          queryParams.append('limit', pageSize)
        }

        console.log('Search params:', Object.fromEntries(queryParams.entries()))
        const response = await axios.get(`/api/student-registration/search?${queryParams}`, headers)

        if (response.data) {
          const { students, currentPage, totalPages, total } = response.data

          setStudents(students || [])

          setPagination((prev) => ({
            ...prev,
            currentPage: parseInt(currentPage) || 1,
            totalPages: parseInt(totalPages) || 1,
            total: parseInt(total) || 0,
            pageSize: pageSize,
          }))

          setHasSearched(true)

          if (exportAll) {
            setAllSearchResults(students || [])
          }
        }
      } catch (error) {
        console.error('Error searching students:', error)
        toast.error(error.response?.data?.message || 'Failed to search students')
      } finally {
        setLoading(false)
      }
    },
    [filters, pagination.pageSize],
  )

  const handleSearch = useCallback(
    async (e) => {
      e?.preventDefault()
      if (!hasAnyFilters()) {
        toast.warning('Please enter at least one search criteria')
        return
      }
      setIsSearchSubmitted(true)
      await performSearch(1, pagination.pageSize)
      await performSearch(1, 100, true)
    },
    [pagination.pageSize, performSearch],
  )

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const headers = getAuthHeaders()
        const [branchesRes, yearsRes, divisionsRes, batchesRes, designationsRes] =
          await Promise.all([
            axios.get('/api/branches', headers),
            axios.get('/api/years', headers),
            axios.get('/api/divisions', headers),
            axios.get('/api/batches', headers),
            axios.get('/api/designations', headers),
          ])

        const studentsRes = await axios.get('/api/student-registration/search', {
          ...headers,
          params: {
            page: 1,
            limit: 1000, // Large limit to get all students for dropdown
          },
        })

        console.log('Fetched students:', studentsRes.data.students) // Debug log

        const studentOptions = (studentsRes.data.students || []).map((student) => ({
          value: student._id,
          label: student.fullName || `${student.firstName} ${student.surName}`.trim(),
        }))

        setOptions({
          students: studentOptions,
          branches: branchesRes.data.map((b) => ({ value: b._id, label: b.name })),
          years: yearsRes.data.map((y) => ({ value: y._id, label: y.name })),
          divisions: divisionsRes.data.map((d) => ({ value: d._id, label: d.name })),
          batches: batchesRes.data.map((b) => ({ value: b._id, label: b.name })),
          designations: designationsRes.data.map((d) => ({ value: d._id, label: d.name })),
        })
      } catch (error) {
        console.error('Error fetching options:', error)
        toast.error('Failed to load options. Please try refreshing the page.')
      }
    }

    fetchOptions()
  }, [])

  useEffect(() => {
    const fetchInstitution = async () => {
      try {
        const response = await axios.get('/api/institution', getAuthHeaders())
        setInstitution(response.data)
      } catch (error) {
        console.error('Error fetching institution:', error)
      }
    }
    fetchInstitution()
  }, [])

  const handlePageChange = useCallback(
    (newPage) => {
      if (newPage === pagination.currentPage) return
      setPagination((prev) => ({
        ...prev,
        currentPage: newPage,
      }))
      performSearch(newPage, pagination.pageSize)
    },
    [pagination.currentPage, pagination.pageSize, performSearch],
  )

  const handleReset = () => {
    setFilters({
      fullName: '',
      student_id: '', // Added student_id
      rollNumber: '',
      universityRollNumber: '',
      branch_id: '',
      year_id: '',
      division_id: '',
      batch_id: '',
    })
    setStudents([])
    setHasSearched(false)
    setIsSearchSubmitted(false)
  }

  const handleDelete = async (studentId) => {
    try {
      const headers = getAuthHeaders()
      if (!headers) return

      await axios.delete(`/api/student-registration/${studentId}`, headers)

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

  const handlePageSizeChange = useCallback(
    (newSize) => {
      setPagination((prev) => ({
        ...prev,
        pageSize: newSize,
        currentPage: 1,
      }))
      performSearch(1, newSize)
    },
    [performSearch],
  )

  const prepareExcelData = () => {
    const headers = [
      'firstName',
      'surName',
      'fatherName',
      'motherName',
      'fullName',
      'dob',
      'gender',
      'age',
      'placeOfBirth',
      'motherTongue',
      'bloodGroup',
      'nationality',
      'religion',
      'caste',
      'category',
      'aadharNumber',
      'panNumber',
      'mobileNumber',
      'alternateNumbers',
      'smsNumbers',
      'fatherNumbers',
      'motherNumbers',
      'email',
      'alternateEmails',
      'fatherOccupation',
      'motherOccupation',
      'familyAnnualIncome',
      'permanentAddress',
      'temporaryAddress',
      'mentor',
      'universityRollNumber',
      'universityAdditionalNumber',
      'rllNumber',
      'branch',
      'year',
      'batch',
      'division',
      'mainSubjects',
      'electiveSubjects',
      'password',
      'documentsComplete',
      'remarks',
    ]

    const rows = allSearchResults.map((student) => [
      student.firstName || '',
      student.surName || '',
      student.fatherName || '',
      student.motherName || '',
      student.fullName || '',
      student.dob ? formatDate(student.dob) : '',
      student.gender || '',
      student.age || '',
      student.placeOfBirth || '',
      student.motherTongue || '',
      student.bloodGroup || '',
      student.nationality || '',
      student.religion || '',
      student.caste || '',
      student.category || '',
      student.aadharNumber || '',
      student.panNumber || '',
      student.mobileNumber || '',
      Array.isArray(student.alternateNumbers) ? student.alternateNumbers.join(', ') : '',
      Array.isArray(student.smsNumbers) ? student.smsNumbers.join(', ') : '',
      Array.isArray(student.fatherNumbers) ? student.fatherNumbers.join(', ') : '',
      Array.isArray(student.motherNumbers) ? student.motherNumbers.join(', ') : '',
      student.email || '',
      Array.isArray(student.alternateEmails) ? student.alternateEmails.join(', ') : '',
      student.fatherOccupation || '',
      student.motherOccupation || '',
      student.familyAnnualIncome ? student.familyAnnualIncome.toString() : '',
      student.permanentAddress || '',
      student.temporaryAddress || '',
      student.mentor_id?.name || '',
      student.universityRollNumber || '',
      student.universityAdditionalNumber || '',
      student.rollNumber || '',
      student.branch_id?.name || '',
      student.year_id?.name || '',
      student.batch_id?.name || '',
      student.division_id?.name || '',
      student.subjects?.main?.map((s) => s.subject_name).join(', ') || '',
      student.subjects?.elective?.map((s) => s.subject_name).join(', ') || '',
      '',
      (student.documentsComplete || '').toLowerCase(),
      student.remarks || '',
    ])

    return [headers, ...rows]
  }

  const ListView = () => (
    <>
      <CTable className="mt-4" hover responsive>
        <CTableHead>
          <CTableRow className="align-middle">
            <CTableHeaderCell>Full Name</CTableHeaderCell>
            <CTableHeaderCell>Roll Number</CTableHeaderCell>
            <CTableHeaderCell>URN</CTableHeaderCell>
            <CTableHeaderCell>Branch</CTableHeaderCell>
            <CTableHeaderCell>Year</CTableHeaderCell>
            <CTableHeaderCell>Division</CTableHeaderCell>
            <CTableHeaderCell>Batch</CTableHeaderCell>
            <CTableHeaderCell>Designation</CTableHeaderCell>
            <CTableHeaderCell>Actions</CTableHeaderCell>
          </CTableRow>
        </CTableHead>
        <CTableBody>
          {Array.isArray(students) &&
            students.map((student) => (
              <CTableRow key={student._id}>
                <CTableDataCell>{student.fullName}</CTableDataCell>
                <CTableDataCell>{student.rollNumber}</CTableDataCell>
                <CTableDataCell>{student.universityRollNumber}</CTableDataCell>
                <CTableDataCell>{student.branch_id?.name || 'N/A'}</CTableDataCell>
                <CTableDataCell>{student.year_id?.name || 'N/A'}</CTableDataCell>
                <CTableDataCell>{student.division_id?.name || 'N/A'}</CTableDataCell>
                <CTableDataCell>{student.batch_id?.name || 'N/A'}</CTableDataCell>
                <CTableDataCell>{student.designation_id?.name || 'N/A'}</CTableDataCell>
                <CTableDataCell className="text-center">
                  {customActionButtons && customActionButtons({ student })}
                  {!hideExtraButtons && (
                    <>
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
                        color="success"
                        size="sm"
                        className="me-2"
                        onClick={() =>
                          setProgressModal({
                            show: true,
                            student,
                            attendanceData: null,
                            loading: false,
                            dateRange: { startDate: '', endDate: '' },
                          })
                        }
                      >
                        Progress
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
                    </>
                  )}
                </CTableDataCell>
              </CTableRow>
            ))}
        </CTableBody>
      </CTable>

      <div className="d-flex justify-content-between align-items-center mt-3 mb-3">
        <div className="d-flex align-items-center"></div>
        <span className="me-2">Show</span>
        <div style={{ minWidth: '120px' }}>
          {' '}
          <CDropdown>
            <CDropdownToggle caret color="secondary" size="sm" className="w-100">
              {pagination.pageSize} entries
            </CDropdownToggle>
            <CDropdownMenu style={{ minWidth: '100%' }}>
              {' '}
              {[5, 10, 25, 50, 100].map((size) => (
                <CDropdownItem
                  key={size}
                  onClick={() => handlePageSizeChange(size)}
                  active={pagination.pageSize === size}
                  style={{ cursor: 'pointer' }}
                >
                  {size} entries
                </CDropdownItem>
              ))}
            </CDropdownMenu>
          </CDropdown>
        </div>
        <span className="ms-2">
          {students.length > 0 ? (
            <>
              Showing {(pagination.currentPage - 1) * pagination.pageSize + 1} to{' '}
              {Math.min(pagination.currentPage * pagination.pageSize, pagination.total)} of{' '}
              {pagination.total} entries
            </>
          ) : (
            'No entries to show'
          )}
        </span>
      </div>

      {pagination.totalPages > 1 && (
        <nav>
          <CPagination size="sm" className="mb-0">
            <CPaginationItem
              onClick={() => handlePageChange(1)}
              disabled={pagination.currentPage === 1}
            >
              «

            </CPaginationItem>
            <CPaginationItem
              onClick={() => handlePageChange(pagination.currentPage - 1)}
              disabled={pagination.currentPage === 1}
            >
              ‹
            </CPaginationItem>

            {[...Array(pagination.totalPages)].map((_, idx) => {

              const pageNumber = idx + 1
              // Show page numbers logic
              if (
                pageNumber === 1 ||
                pageNumber === pagination.totalPages ||
                (pageNumber >= pagination.currentPage - 1 &&
                  pageNumber <= pagination.currentPage + 1)
              ) {
                return (
                  <CPaginationItem
                    key={pageNumber}
                    active={pageNumber === pagination.currentPage}
                    onClick={() => handlePageChange(pageNumber)}
                  >
                    {pageNumber}
                  </CPaginationItem>
                )
              }
              if (
                pageNumber === pagination.currentPage - 2 ||
                pageNumber === pagination.currentPage + 2
              ) {
                return (
                  <CPaginationItem key={`ellipsis-${pageNumber}`} disabled>
                    ...
                  </CPaginationItem>
                )
              }
              return null
            })}

            <CPaginationItem
              onClick={() => handlePageChange(pagination.currentPage + 1)}
              disabled={pagination.currentPage === pagination.totalPages}
            >
              ›
            </CPaginationItem>
            <CPaginationItem
              onClick={() => handlePageChange(pagination.totalPages)}
              disabled={pagination.currentPage === pagination.totalPages}
            >
              »
            </CPaginationItem>
          </CPagination>
        </nav>
      )}
    </>
  )

  return (
    <CCard>
      <CCardHeader className="d-flex justify-content-between align-items-center">
        <h5>Student Search</h5>
        {!hideExportButtons && isSearchSubmitted && allSearchResults.length > 0 && (
          <ExportButtons
            elementId="studentSearchResults"
            filename="student_search_results"
            reportTitle="Student Search Results"
            excelData={prepareExcelData()}
            institution={institution}
            exportPdf={false}
          />
        )}
      </CCardHeader>
      <CCardBody>
        <CForm onSubmit={handleSearch}>
          <div className="row g-3">
            <div className="col-md-4">
              <CFormLabel>Full Name</CFormLabel>
              <div className="position-relative">
                <Select
                  options={options.students}
                  value={options.students.find((option) => option.label === filters.fullName)}
                  onChange={handleFullNameSearch}
                  onInputChange={handleInputChange}
                  isClearable
                  isSearchable
                  placeholder="Type or select student name"
                  noOptionsMessage={() =>
                    filters.fullName ? 'No matching students' : 'Type to search'
                  }
                  classNamePrefix="select"
                  styles={{
                    control: (base) => ({
                      ...base,
                      minHeight: '38px',
                    }),
                  }}
                />
              </div>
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
            <CButton type="submit" color="primary" disabled={!hasAnyFilters()}>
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
            {isSearchSubmitted && (
              <div id="studentSearchResults">
                {students.length === 0 ? (
                  <div className="text-center mt-4">
                    <p>No students found</p>
                  </div>
                ) : (
                  <ListView />
                )}
              </div>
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
          getAuthHeaders={getAuthHeaders}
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
          <CButton color="secondary">Cancel</CButton>
        </CModalFooter>
      </CModal>

      {progressModal.show && (
        <ProgressModal
          show={progressModal.show}
          student={progressModal.student}
          onClose={() => setProgressModal((prev) => ({ ...prev, show: false }))}
          getAuthHeaders={getAuthHeaders}
          institution={institution}
        />
      )}
    </CCard>
  )
}

StudentSearch.propTypes = {
  customActionButtons: PropTypes.func,
  hideDefaultButtons: PropTypes.bool,
  hideExportButtons: PropTypes.bool,
  hideExtraButtons: PropTypes.bool,
}

StudentSearch.defaultProps = {
  hideDefaultButtons: false,
  hideExportButtons: false,
  hideExtraButtons: false,
}

export { StudentDetailsModal }
export default StudentSearch
