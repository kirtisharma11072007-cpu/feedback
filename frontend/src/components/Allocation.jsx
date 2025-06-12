import React, { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axios from '../utils'
import {
  CCard,
  CCardBody,
  CCardHeader,
  CForm,
  CFormSelect,
  CFormLabel,
  CButton,
  CContainer,
  CRow,
  CCol,
  CSpinner,
  CAlert,
} from '@coreui/react'
import { useDropzone } from 'react-dropzone'
import CIcon from '@coreui/icons-react'
import {
  cilCloudUpload,
  cilArrowCircleBottom,
  cilArrowCircleTop,
  cilCloudDownload,
} from '@coreui/icons'
import { toast } from 'react-toastify'
import * as XLSX from 'xlsx'

const AllocationForm = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const editMode = Boolean(id)

  const [formData, setFormData] = useState({
    branch: '',
    subject: '',
    category: 'Theory',
    registers: '',
    batch: '',
    division: '',
    year: '',
    day: '',
    startTime: { hours: '00', minutes: '00' },
    endTime: { hours: '00', minutes: '00' },
    maxClasses: '',
    hall: '',
  })

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  const hours = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'))
  const minutes = Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, '0'))

  const [options, setOptions] = useState({
    branches: [],
    subjects: [],
    faculties: [],
    batches: [],
    divisions: [],
    years: [],
  })

  const [filteredSubjects, setFilteredSubjects] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [showForm, setShowForm] = useState(true)
  const [isImporting, setIsImporting] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token')
    if (!token) {
      throw new Error('No authentication token found')
    }
    return {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  }

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        setError(null)
        const [branchRes, subjectRes, teacherRes, batchRes, divisionRes, yearRes] =
          await Promise.all([
            axios.get('/api/branches', getAuthHeaders()),
            axios.get('/api/subjects', getAuthHeaders()),
            axios.get('/api/faculty', getAuthHeaders()),
            axios.get('/api/batches', getAuthHeaders()),
            axios.get('/api/divisions', getAuthHeaders()),
            axios.get('/api/years', getAuthHeaders()),
          ])

        if (
          !branchRes.data ||
          !subjectRes.data ||
          !teacherRes.data ||
          !batchRes.data ||
          !divisionRes.data ||
          !yearRes.data
        ) {
          throw new Error('Invalid data received from server')
        }

        setOptions({
          branches: branchRes.data.map((item) => ({ value: item._id, label: item.name })),
          subjects: subjectRes.data.map((item) => ({
            value: item._id,
            label: item.name,
            original: item, // Store the complete subject data
          })),
          faculties: teacherRes.data.map((item) => ({
            value: item._id,
            label:
              item.name ||
              item.fullName ||
              `${item.firstName || ''} ${item.surName || ''}`.trim() ||
              'Unknown Faculty',
          })),
          batches: batchRes.data.map((item) => ({ value: item._id, label: item.name })),
          divisions: divisionRes.data.map((item) => ({ value: item._id, label: item.name })),
          years: yearRes.data.map((item) => ({ value: item._id, label: item.name })),
        })

        if (editMode) {
          const allocationRes = await axios.get(`/api/allocations/${id}`, getAuthHeaders())
          if (!allocationRes.data) {
            throw new Error('Failed to fetch allocation data')
          }
          const data = allocationRes.data

          setFormData({
            branch: data.branch_id?._id,
            subject: data.subject_id?._id,
            registers: data.register_ids?._id,
            batch: data.batch_id?._id,
            division: data.division_id?._id,
            year: data.year_id?._id,
            day: data.day,
            category: data.category || 'Theory',
            startTime: data.startTime || { hours: '00', minutes: '00' },
            endTime: data.endTime || { hours: '00', minutes: '00' },
            maxClasses: data.maxClasses,
            hall: data.hall,
          })
        }
      } catch (error) {
        console.error('Error fetching data:', error)
        if (error.response?.status === 401) {
          toast.error('Please login to continue')
          navigate('/login')
        } else {
          setError(error.response?.data?.message || 'Failed to load necessary data')
          toast.error(
            'Error loading form data: ' + (error.response?.data?.message || error.message),
          )
        }
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [editMode, id, navigate])

  useEffect(() => {
    if (formData.branch && options.subjects.length > 0) {
      const subjectsForBranch = options.subjects.filter((subject) => {
        const subjectData = subject.original || {}
        return subjectData.branch?.some((b) => b._id === formData.branch)
      })
      setFilteredSubjects(subjectsForBranch)

      // Clear subject selection if current subject doesn't belong to selected branch
      if (formData.subject && !subjectsForBranch.some((s) => s.value === formData.subject)) {
        setFormData((prev) => ({ ...prev, subject: '' }))
      }
    } else {
      setFilteredSubjects([])
    }
  }, [formData.branch, options.subjects])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)

    const requiredFields = {
      branch: 'Branch',
      subject: 'Subject',
      registers: 'Faculty',
      division: 'Division',
      year: 'Year',
      category: 'Category',
    }

    const missingFields = Object.entries(requiredFields)
      .filter(([key]) => !formData[key])
      .map(([, label]) => label)

    if (missingFields.length > 0) {
      toast.error(`Required fields missing: ${missingFields.join(', ')}`)
      setIsSubmitting(false)
      return
    }

    try {
      const selectedSubject = options.subjects.find((sub) => sub.value === formData.subject)
      if (!selectedSubject) {
        throw new Error('Please select a subject')
      }

      if (!formData.registers) {
        throw new Error('Please select a faculty member')
      }

      const payload = {
        branch_id: formData.branch,
        subject_id: formData.subject,
        subject_name: selectedSubject.label, // Make sure subject_name is included
        register_ids: formData.registers,
        category: formData.category,
        batch_id: formData.batch || undefined,
        division_id: formData.division,
        year_id: formData.year,
        day: formData.day || undefined,
        startTime: formData.startTime || undefined,
        endTime: formData.endTime || undefined,
        maxClasses: formData.maxClasses || undefined,
        hall: formData.hall || undefined,
      }

      const url = editMode ? `/api/allocations/${id}` : '/api/allocations'

      await axios({
        method: editMode ? 'put' : 'post',
        url,
        data: payload,
        ...getAuthHeaders(),
      })

      toast.success(`Allocation ${editMode ? 'updated' : 'created'} successfully!`)
      navigate('/view-allocation')
    } catch (error) {
      console.error('Error saving allocation:', error)
      if (error.response?.status === 401) {
        toast.error('Please login to continue')
        navigate('/login')
      } else if (error.response?.status === 409) {
        toast.error(
          'This allocation already exists. Please check the following:\n' +
            '- Same faculty\n' +
            '- Same subject\n' +
            '- Same branch\n' +
            '- Same year\n' +
            '- Same division\n' +
            '- Same batch (if applicable)\n' +
            '- Same category',
          { autoClose: 6000 },
        )
      } else {
        toast.error(error.response?.data?.message || 'Failed to save allocation')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSelectChange = (field, selectedOption) => {
    setFormData((prev) => ({
      ...prev,
      [field]: selectedOption.value,
    }))
  }

  const handleTimeChange = (timeType, field, value) => {
    setFormData((prev) => ({
      ...prev,
      [timeType]: {
        ...prev[timeType],
        [field]: value,
      },
    }))
  }

  const onDrop = useCallback((acceptedFiles) => {
    const file = acceptedFiles[0]
    setSelectedFile(file)
    toast.success(`File "${file.name}" selected successfully`)
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
    },
    multiple: false,
  })

  const handleImportSubmit = async () => {
    if (!selectedFile) {
      toast.error('Please select a file first')
      return
    }

    setIsImporting(true)
    try {
      const reader = new FileReader()
      reader.onload = async (e) => {
        try {
          const data = e.target.result
          const workbook = XLSX.read(data, { type: 'array' })
          const sheetName = workbook.SheetNames[0]
          const worksheet = workbook.Sheets[sheetName]
          const jsonData = XLSX.utils.sheet_to_json(worksheet)

          const errors = []
          const validAllocations = []
          const requiredFields = ['Branch', 'Subject', 'Faculty', 'Division', 'Year']

          // Validate each row
          jsonData.forEach((row, index) => {
            const rowErrors = []

            // Check for required fields
            requiredFields.forEach((field) => {
              if (!row[field]) {
                rowErrors.push(`Missing ${field}`)
              } else if (row[field].toString().trim() === '') {
                rowErrors.push(`Empty ${field}`)
              }
            })

            // Find IDs for the row data
            const branch_id = options.branches.find(
              (opt) => opt.label.trim().toLowerCase() === row.Branch?.trim().toLowerCase(),
            )?.value
            const subject_id = options.subjects.find(
              (opt) => opt.label.trim().toLowerCase() === row.Subject?.trim().toLowerCase(),
            )?.value
            const register_ids = options.faculties.find(
              (opt) => opt.label.trim().toLowerCase() === row.Faculty?.trim().toLowerCase(),
            )?.value
            const batch_id = row.Batch
              ? options.batches.find(
                  (opt) => opt.label.trim().toLowerCase() === row.Batch?.trim().toLowerCase(),
                )?.value
              : undefined
            const division_id = options.divisions.find(
              (opt) => opt.label.trim().toLowerCase() === row.Division?.trim().toLowerCase(),
            )?.value
            const year_id = options.years.find(
              (opt) => opt.label.trim().toLowerCase() === row.Year?.trim().toLowerCase(),
            )?.value

            // Check if IDs were found
            if (!branch_id) rowErrors.push('Branch not found in system')
            if (!subject_id) rowErrors.push('Subject not found in system')
            if (!register_ids) rowErrors.push('Faculty not found in system')
            if (row.Batch && !batch_id) rowErrors.push('Batch not found in system')
            if (!division_id) rowErrors.push('Division not found in system')
            if (!year_id) rowErrors.push('Year not found in system')

            // Validate time format
            const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/
            if (row.StartTime && !timeRegex.test(row.StartTime)) {
              rowErrors.push('Invalid Start Time format (use HH:MM)')
            }
            if (row.EndTime && !timeRegex.test(row.EndTime)) {
              rowErrors.push('Invalid End Time format (use HH:MM)')
            }

            if (rowErrors.length > 0) {
              errors.push({
                row: index + 2, // Add 2 to account for 0-based index and header row
                errors: rowErrors,
              })
            } else {
              // If no errors, add to valid allocations
              validAllocations.push({
                branch_id,
                subject_id,
                subject_name: row.Subject, // Keep this line as it's required now
                register_ids,
                category: row.Category || 'Theory',
                batch_id,
                division_id,
                year_id,
                day: row.Day,
                startTime: row.StartTime
                  ? {
                      hours: row.StartTime.split(':')[0],
                      minutes: row.StartTime.split(':')[1],
                    }
                  : undefined,
                endTime: row.EndTime
                  ? {
                      hours: row.EndTime.split(':')[0],
                      minutes: row.EndTime.split(':')[1],
                    }
                  : undefined,
                maxClasses: row.MaxClasses,
                hall: row.Hall,
              })
            }
          })

          // Show errors if any
          if (errors.length > 0) {
            errors.forEach((error) => {
              toast.error(
                <div>
                  <strong>Row {error.row}:</strong>
                  <ul style={{ marginBottom: 0, paddingLeft: 20 }}>
                    {error.errors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>,
                {
                  autoClose: 7000,
                  position: 'top-right',
                },
              )
            })

            toast.warn(
              <div>
                <strong>Import Summary:</strong>
                <br />
                Valid entries: {validAllocations.length}
                <br />
                Errors found: {errors.length}
                <br />
                Check the error messages for details.
              </div>,
              { autoClose: false },
            )
          }

          // Process valid allocations
          let successCount = 0
          let errorCount = 0

          for (const allocation of validAllocations) {
            try {
              await axios.post('/api/allocations', allocation, getAuthHeaders())
              successCount++
            } catch (error) {
              console.error('Error importing allocation:', error)
              errorCount++
              toast.error(
                `Failed to import allocation: ${error.response?.data?.message || error.message}`,
              )
            }
          }

          // Show final results
          if (successCount > 0) {
            toast.success(`Successfully imported ${successCount} allocations`)
          }
          if (errorCount > 0) {
            toast.error(`Failed to import ${errorCount} allocations`)
          }
        } catch (error) {
          console.error('Error processing file:', error)
          toast.error('Error processing file. Please check the format.')
        }
        setIsImporting(false)
        setSelectedFile(null)
      }

      reader.readAsArrayBuffer(selectedFile)
    } catch (error) {
      console.error('Import error:', error)
      toast.error('Error during import')
      setIsImporting(false)
      setSelectedFile(null)
    }
  }

  const generateImportTemplate = () => {
    try {
      const headers = [
        'Branch',
        'Subject',
        'Category',
        'Faculty',
        'Batch',
        'Division',
        'Year',
        'Day',
        'StartTime',
        'EndTime',
        'MaxClasses',
        'Hall',
      ]

      const sampleData = [
        [
          'Computer Science', // Branch name exactly as in system
          'Data Structures', // Subject name exactly as in system
          'Theory', // Theory or Practical
          'John Doe', // Faculty full name exactly as in system
          'A', // Batch name (optional)
          'A', // Division name
          'First Year', // Year name
          'Monday', // Day (optional)
          '09:00', // StartTime (optional, 24-hour format)
          '10:00', // EndTime (optional, 24-hour format)
          '30', // MaxClasses (optional)
          'Room 101', // Hall (optional)
        ],
        [
          'Computer Science',
          'Programming Lab',
          'Practical',
          'Jane Smith',
          'B1',
          'A',
          'First Year',
          'Tuesday',
          '14:00',
          '16:00',
          '15',
          'Lab 2',
        ],
      ]

      const ws = XLSX.utils.aoa_to_sheet([headers, ...sampleData])
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, 'Import Template')

      // Add column widths
      ws['!cols'] = headers.map(() => ({ wch: 15 }))

      XLSX.writeFile(wb, 'allocation_import_template.xlsx')
    } catch (error) {
      console.error('Error generating template:', error)
      toast.error('Error generating template file')
    }
  }

  if (loading) {
    return (
      <div
        className="d-flex justify-content-center align-items-center"
        style={{ minHeight: '200px' }}
      >
        <CSpinner />
      </div>
    )
  }

  if (error) {
    return <CAlert color="danger">{error}</CAlert>
  }

  const RequiredLabel = ({ children }) => (
    <CFormLabel className="flex items-center gap-1">
      {children}
      <span className="text-red-500 text-xs">*</span>
    </CFormLabel>
  )

  return (
    <div className="p-4">
      <h4 className="mb-4">{editMode ? 'Edit Allocation' : 'Create Allocation'}</h4>
      {error && <CAlert color="danger">{error}</CAlert>}

      <CCard className="mb-4">
        <CCardHeader
          className="d-flex justify-content-between align-items-center"
          onClick={() => setShowImport(!showImport)}
          style={{ cursor: 'pointer' }}
        >
          <strong>Import Allocations</strong>
          <CButton color="link" className="p-0 text-decoration-none">
            <CIcon icon={showImport ? cilArrowCircleTop : cilArrowCircleBottom} size="lg" />
          </CButton>
        </CCardHeader>

        <div
          className={`form-collapse ${showImport ? 'show' : ''}`}
          style={{
            maxHeight: showImport ? '5000px' : '0',
            overflow: 'hidden',
            transition: 'max-height 0.5s ease-in-out',
          }}
        >
          <CCardBody className="p-4">
            <div className="mb-4 bg-light p-3 rounded">
              <h6 className="mb-3">Import Instructions:</h6>
              <ol className="mb-3">
                <li>Download the template file using the button below</li>
                <li>
                  Fill in the data following these guidelines:
                  <ul className="mt-2">
                    <li>
                      <strong>Branch, Subject, Faculty:</strong> Names must exactly match the system
                    </li>
                    <li>
                      <strong>Category:</strong> Must be either "Theory" or "Practical"
                    </li>
                    <li>
                      <strong>Division, Year:</strong> Required fields, must match system names
                    </li>
                    <li>
                      <strong>Batch:</strong> Optional, leave empty for theory classes
                    </li>
                    <li>
                      <strong>Day:</strong> Optional, must be full day name (Monday, Tuesday, etc.)
                    </li>
                    <li>
                      <strong>StartTime, EndTime:</strong> Optional, use 24-hour format (HH:MM)
                    </li>
                    <li>
                      <strong>MaxClasses:</strong> Optional, numeric value
                    </li>
                    <li>
                      <strong>Hall:</strong> Optional, text value
                    </li>
                  </ul>
                </li>
                <li>Save the file and upload using the dropzone below</li>
              </ol>
              <CButton
                color="primary"
                variant="outline"
                className="d-flex align-items-center gap-2"
                onClick={generateImportTemplate}
              >
                <CIcon icon={cilCloudDownload} />
                Download Import Template
              </CButton>
            </div>

            <div
              {...getRootProps()}
              className={`
                import-box
                d-flex flex-column align-items-center justify-content-center
                border-2 border-dashed rounded-3 p-5
                ${isDragActive ? 'active' : ''}
                ${selectedFile ? 'has-file' : ''}
              `}
              style={{
                minHeight: '300px',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                background: isDragActive ? 'rgba(50, 31, 219, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                borderColor: selectedFile ? '#2eb85c' : isDragActive ? '#321fdb' : '#999',
              }}
            >
              <input {...getInputProps()} />
              <div className="text-center">
                <CIcon
                  icon={cilCloudUpload}
                  size="3xl"
                  className={`mb-3 ${
                    selectedFile ? 'text-success' : isDragActive ? 'text-primary' : 'text-secondary'
                  }`}
                  style={{ width: '64px', height: '64px' }}
                />

                {selectedFile ? (
                  <>
                    <h3 className="text-success mb-3">Ready to Import</h3>
                    <div className="file-info p-3 bg-light rounded">
                      <p className="mb-1">
                        <strong>File:</strong> {selectedFile.name}
                      </p>
                      <p className="mb-0 text-muted">
                        {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <h3 className={isDragActive ? 'text-primary mb-3' : 'mb-3'}>
                      {isDragActive ? 'Drop your file here' : 'Upload Excel File'}
                    </h3>
                    <p className="text-muted mb-2">
                      Drag & drop your Excel file here or click to browse
                    </p>
                    <p className="text-muted small">Supported formats: .xlsx, .xls</p>
                  </>
                )}
              </div>
            </div>

            {selectedFile && (
              <div className="d-flex justify-content-center mt-4">
                <CButton
                  color="primary"
                  size="lg"
                  onClick={handleImportSubmit}
                  disabled={isImporting}
                  className="px-5 py-2"
                  style={{ minWidth: '200px' }}
                >
                  {isImporting ? (
                    <>
                      <CSpinner size="sm" className="me-2" />
                      Importing...
                    </>
                  ) : (
                    <>
                      <CIcon icon={cilCloudUpload} className="me-2" />
                      Import Allocations
                    </>
                  )}
                </CButton>
              </div>
            )}
          </CCardBody>
        </div>
      </CCard>

      <CCard>
        <CCardHeader
          className="d-flex justify-content-between align-items-center"
          onClick={() => setShowForm(!showForm)}
          style={{ cursor: 'pointer' }}
        >
          <strong>{editMode ? 'Edit Allocation' : 'Create Allocation'}</strong>
          <CButton color="link" className="p-0 text-decoration-none">
            <CIcon icon={showForm ? cilArrowCircleTop : cilArrowCircleBottom} size="lg" />
          </CButton>
        </CCardHeader>

        <div
          className={`form-collapse ${showForm ? 'show' : ''}`}
          style={{
            maxHeight: showForm ? '5000px' : '0',
            overflow: 'hidden',
            transition: 'max-height 0.5s ease-in-out',
          }}
        >
          <CCardBody>
            <CForm onSubmit={handleSubmit} className="row g-3">
              <CCol md={4}>
                <RequiredLabel>Branch</RequiredLabel>
                <CFormSelect
                  name="branch"
                  value={formData.branch}
                  onChange={(e) => handleSelectChange('branch', { value: e.target.value })}
                >
                  <option value="">Select Branch</option>
                  {options.branches.map((branch) => (
                    <option key={branch.value} value={branch.value}>
                      {branch.label}
                    </option>
                  ))}
                </CFormSelect>
              </CCol>

              <CCol md={4}>
                <RequiredLabel>Subject</RequiredLabel>
                <CFormSelect
                  name="subject"
                  value={formData.subject}
                  onChange={(e) => handleSelectChange('subject', { value: e.target.value })}
                  disabled={!formData.branch} // Disable if no branch selected
                >
                  <option value="">
                    {!formData.branch ? 'Select Branch First' : 'Select Subject'}
                  </option>
                  {filteredSubjects.map((subject) => (
                    <option key={subject.value} value={subject.value}>
                      {subject.label}
                    </option>
                  ))}
                </CFormSelect>
              </CCol>

              <CCol md={4}>
                <RequiredLabel>Category</RequiredLabel>
                <CFormSelect
                  name="category"
                  value={formData.category}
                  onChange={(e) => setFormData((prev) => ({ ...prev, category: e.target.value }))}
                >
                  <option value="Theory">Theory</option>
                  <option value="Practical">Practical</option>
                </CFormSelect>
              </CCol>

              <CCol md={4}>
                <RequiredLabel>Faculty</RequiredLabel>
                <CFormSelect
                  name="registers"
                  value={formData.registers}
                  onChange={(e) => setFormData((prev) => ({ ...prev, registers: e.target.value }))}
                  required
                >
                  <option value="">Select Faculty</option>
                  {options.faculties.map((faculty) => (
                    <option key={faculty.value} value={faculty.value}>
                      {faculty.label}
                    </option>
                  ))}
                </CFormSelect>
              </CCol>

              <CCol md={4}>
                <CFormLabel>Batch</CFormLabel>
                <CFormSelect
                  name="batch"
                  value={formData.batch}
                  onChange={(e) => handleSelectChange('batch', { value: e.target.value })}
                >
                  <option value="">Select Batch</option>
                  {options.batches.map((batch) => (
                    <option key={batch.value} value={batch.value}>
                      {batch.label}
                    </option>
                  ))}
                </CFormSelect>
              </CCol>

              <CCol md={4}>
                <RequiredLabel>Division</RequiredLabel>
                <CFormSelect
                  name="division"
                  value={formData.division}
                  onChange={(e) => handleSelectChange('division', { value: e.target.value })}
                >
                  <option value="">Select Division</option>
                  {options.divisions.map((division) => (
                    <option key={division.value} value={division.value}>
                      {division.label}
                    </option>
                  ))}
                </CFormSelect>
              </CCol>

              <CCol md={4}>
                <RequiredLabel>Year</RequiredLabel>
                <CFormSelect
                  name="year"
                  value={formData.year}
                  onChange={(e) => handleSelectChange('year', { value: e.target.value })}
                >
                  <option value="">Select Year</option>
                  {options.years.map((year) => (
                    <option key={year.value} value={year.value}>
                      {year.label}
                    </option>
                  ))}
                </CFormSelect>
              </CCol>

              <CCol md={4}>
                <CFormLabel>Day</CFormLabel>
                <CFormSelect
                  name="day"
                  value={formData.day}
                  onChange={(e) => setFormData((prev) => ({ ...prev, day: e.target.value }))}
                >
                  {days.map((day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ))}
                </CFormSelect>
              </CCol>

              <CCol md={4}>
                <CFormLabel>Start Time</CFormLabel>
                <CRow className="g-2">
                  <CCol>
                    <CFormSelect
                      value={formData.startTime.hours}
                      onChange={(e) => handleTimeChange('startTime', 'hours', e.target.value)}
                    >
                      {hours.map((hour) => (
                        <option key={hour} value={hour}>
                          {hour}
                        </option>
                      ))}
                    </CFormSelect>
                  </CCol>
                  <CCol>
                    <CFormSelect
                      value={formData.startTime.minutes}
                      onChange={(e) => handleTimeChange('startTime', 'minutes', e.target.value)}
                    >
                      {minutes.map((minute) => (
                        <option key={minute} value={minute}>
                          {minute}
                        </option>
                      ))}
                    </CFormSelect>
                  </CCol>
                </CRow>
              </CCol>

              <CCol md={4}>
                <CFormLabel>End Time</CFormLabel>
                <CRow className="g-2">
                  <CCol>
                    <CFormSelect
                      value={formData.endTime.hours}
                      onChange={(e) => handleTimeChange('endTime', 'hours', e.target.value)}
                    >
                      {hours.map((hour) => (
                        <option key={hour} value={hour}>
                          {hour}
                        </option>
                      ))}
                    </CFormSelect>
                  </CCol>
                  <CCol>
                    <CFormSelect
                      value={formData.endTime.minutes}
                      onChange={(e) => handleTimeChange('endTime', 'minutes', e.target.value)}
                    >
                      {minutes.map((minute) => (
                        <option key={minute} value={minute}>
                          {minute}
                        </option>
                      ))}
                    </CFormSelect>
                  </CCol>
                </CRow>
              </CCol>

              <CCol md={4}>
                <CFormLabel>Max Classes</CFormLabel>
                <input
                  type="number"
                  className="form-control"
                  value={formData.maxClasses}
                  onChange={(e) => setFormData((prev) => ({ ...prev, maxClasses: e.target.value }))}
                  min="1"
                />
              </CCol>

              <CCol md={4}>
                <CFormLabel>Hall</CFormLabel>
                <input
                  type="text"
                  className="form-control"
                  value={formData.hall}
                  onChange={(e) => setFormData((prev) => ({ ...prev, hall: e.target.value }))}
                  placeholder="Enter hall name"
                />
              </CCol>

              <CCol xs={12}>
                <CButton color="primary" type="submit" disabled={isSubmitting} className="me-2">
                  {isSubmitting ? (
                    <>
                      <CSpinner size="sm" className="me-2" />
                      Saving...
                    </>
                  ) : editMode ? (
                    'Update'
                  ) : (
                    'Submit'
                  )}
                </CButton>
                <CButton color="secondary" onClick={() => navigate('/view-allocation')}>
                  Cancel
                </CButton>
              </CCol>
            </CForm>
          </CCardBody>
        </div>
      </CCard>

      <style>
        {`
          .form-collapse {
            transition: max-height 0.5s ease-in-out;
          }
          .form-collapse.show {
            max-height: 5000px;
          }
          .import-box {
            transition: all 0.3s ease;
          }
          .import-box.active {
            border-color: #321fdb;
            background-color: rgba(50, 31, 219, 0.05);
          }
          .import-box.has-file {
            border-color: #2eb85c;
          }
        `}
      </style>
    </div>
  )
}

export default AllocationForm
