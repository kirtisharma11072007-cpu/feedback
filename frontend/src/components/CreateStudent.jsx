/* eslint-disable prettier/prettier */
import React, { useState, useEffect, useCallback } from 'react'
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
} from '@coreui/react'
import { toast } from 'react-toastify'
import Select, { components } from 'react-select'
import {
  cilPencil,
  cilCloudUpload,
  cilArrowCircleBottom,
  cilArrowCircleTop,
  cilCloudDownload,
} from '@coreui/icons'
import CIcon from '@coreui/icons-react'
import { useDropzone } from 'react-dropzone'
import * as XLSX from 'xlsx'

const debounce = (func, wait) => {
  let timeout
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

const CreateStudent = () => {
  const [mentors, setMentors] = useState([])
  const [subjects, setSubjects] = useState({ main: [], elective: [] })
  const [selectedMainSubjects, setSelectedMainSubjects] = useState([])
  const [selectedElectiveSubjects, setSelectedElectiveSubjects] = useState([])
  const [formErrors, setFormErrors] = useState({})
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    firstName: "",
    surName: "",
    fatherName: "",
    motherName: "",
    fullName: "",
    dob: "",
    gender: "",
    age: "",
    placeOfBirth: "",
    motherTongue: "",
    bloodGroup: "",
    nationality: "indian",
    religion: "",
    caste: "",
    category: "",
    aadharNumber: "",
    panNumber: "",
    mobileNumber: "",
    smsNumbers: [],
    alternateNumbers: [],
    fatherNumbers: [],
    motherNumbers: [],
    fatherOccupation: "",
    motherOccupation: "",
    familyAnnualIncome: "",
    email: "",
    alternateEmails: [],
    permanentAddress: "",
    temporaryAddress: "",
    mentor_id: "",
    universityRollNumber: "",
    universityAdditionalNumber: "",
    rollNumber: "",
    branch_id: "",
    year_id: "",
    batch_id: "",
    division_id: "",
    password: "",
    designation_id: "",
    documentsComplete: "pending",
    remarks: "",
    subjects: {
      main: [],
      elective: []
    },
  })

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

  const [branchOptions, setBranchOptions] = useState([])
  const [divisionOptions, setDivisionOptions] = useState([])
  const [batchOptions, setBatchOptions] = useState([])
  const [yearOptions, setYearOptions] = useState([])
  const [designationOptions, setDesignationOptions] = useState([])

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token')?.trim() // Add trim() to remove any whitespace
    if (!token) {
      toast.error('Authentication token missing. Please login again.')
      return null
    }
    return {
      headers: {
        'x-auth-token': token.replace(/[\r\n]+/g, ''), // Remove any line breaks
        'Content-Type': 'application/json'
      }
    }
  }

  const makeAuthenticatedRequest = async (url) => {
    const headers = getAuthHeaders()
    if (!headers) return null

    try {
      const response = await axios.get(url, headers)
      return response.data
    } catch (error) {
      console.error(`Error fetching from ${url}:`, error)
      if (error.response?.status === 400) {
        toast.error('Authentication failed. Please login again.')
      } else {
        toast.error(`Failed to fetch data: ${error.message}`)
      }
      return null
    }
  }

  useEffect(() => {
    const fetchMentors = async () => {
      const data = await makeAuthenticatedRequest('/api/teachers')
      if (data) {
        setMentors(data)
      }
    }
    fetchMentors()
  }, [])

  useEffect(() => {
    const fetchSubjects = async () => {
      const data = await makeAuthenticatedRequest('/api/subjects')
      if (data) {
        // Filter subjects by type
        const mainSubjects = data.filter(subject => subject.type === 'main')
        const electiveSubjects = data.filter(subject => subject.type === 'elective')
        setSubjects({
          main: mainSubjects,
          elective: electiveSubjects
        })
      }
    }
    fetchSubjects()
  }, [])

  useEffect(() => {
    const fetchBranches = async () => {
      const data = await makeAuthenticatedRequest('/api/branches')
      if (data) {
        setBranchOptions(
          data.map((branch) => ({
            value: branch._id,
            label: branch.name,
          }))
        )
      }
    }
    fetchBranches()
  }, [])

  useEffect(() => {
    const fetchDivisions = async () => {
      const data = await makeAuthenticatedRequest('/api/divisions')
      if (data) {
        setDivisionOptions(
          data.map((division) => ({
            value: division._id,
            label: division.name,
          }))
        )
      }
    }
    fetchDivisions()
  }, [])

  useEffect(() => {
    const fetchBatches = async () => {
      try {
        const response = await axios.get('/api/batches', getAuthHeaders())
        setBatchOptions(
          response.data.map((batch) => ({
            value: batch._id,
            label: batch.name,
          })),
        )
      } catch (error) {
        toast.error('Failed to fetch batches')
        console.error('Error fetching batches:', error)
      }
    }
    fetchBatches()
  }, [])

  useEffect(() => {
    const fetchYears = async () => {
      const data = await makeAuthenticatedRequest('/api/years')
      if (data) {
        setYearOptions(
          data.map((year) => ({
            value: year._id,
            label: year.name,
          }))
        )
      }
    }
    fetchYears()
  }, [])

  useEffect(() => {
    const fetchDesignations = async () => {
      try {
        console.log('Starting to fetch designations...');
        const response = await axios.get(
          '/api/designations',
          getAuthHeaders()
        );
        console.log('Raw designation data:', response.data);

        if (response.data && Array.isArray(response.data)) {
          const formattedDesignations = response.data.map(designation => ({
            value: designation._id,
            label: designation.name.charAt(0).toUpperCase() + designation.name.slice(1).toLowerCase()
          }));
          setDesignationOptions(formattedDesignations);
        } else {
          toast.error('Failed to load designations properly');
        }
      } catch (error) {
        toast.error('Failed to fetch designations');
      }
    };
    fetchDesignations();
  }, [])

  const handlePhoneNumberChange = (e, field) => {
    let value = e.target.value;

    if (field === 'mobileNumber') {
      value = value.trim();
      setFormData(prev => ({
        ...prev,
        [field]: value.replace(/[^0-9]/g, '')
      }));
    } else {
      const numbers = value
        .split(',')
        .map(num => num.trim().replace(/[^0-9]/g, ''))
        .filter(num => num);

      setFormData(prev => ({
        ...prev,
        [field]: numbers
      }));
    }
  };

  const initialFormState = {
    firstName: "",
    surName: "",
    fatherName: "",
    motherName: "",
    fullName: "",
    dob: "",
    gender: "",
    age: "",
    placeOfBirth: "",
    motherTongue: "",
    bloodGroup: "",
    nationality: "indian",
    religion: "",
    caste: "",
    category: "",
    aadharNumber: "",
    panNumber: "",
    mobileNumber: "",
    smsNumbers: [],
    alternateNumbers: [],
    fatherNumbers: [],
    motherNumbers: [],
    fatherOccupation: "",
    motherOccupation: "",
    familyAnnualIncome: "",
    email: "",
    alternateEmails: [],
    permanentAddress: "",
    temporaryAddress: "",
    mentor_id: "",
    universityRollNumber: "",
    universityAdditionalNumber: "",
    rollNumber: "",
    branch_id: "",
    year_id: "",
    batch_id: "",
    division_id: "",
    password: "",
    designation_id: "",
    documentsComplete: "pending",
    remarks: "",
    subjects: {
      main: [],
      elective: []
    },
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const submissionData = { ...formData };

      if (submissionData.smsNumbers && submissionData.smsNumbers.length > 0) {
        submissionData.smsNumbers = submissionData.smsNumbers.map(num => {
          return num.toString().replace(/^91/, '');
        });
      }

      submissionData.subject_ids = [
        ...selectedMainSubjects.map(sub => sub.value),
        ...selectedElectiveSubjects.map(sub => sub.value)
      ];

      delete submissionData.subjects;

      const response = await axios.post(
        '/api/students/register',
        submissionData,
        getAuthHeaders()
      );

      toast.success('Student registered successfully');
      setFormData(initialFormState);
      setSelectedMainSubjects([]);
      setSelectedElectiveSubjects([]);
    } catch (error) {
      console.error('Registration error:', error);
      const errorMessage = error.response?.data?.details?.map(err => err.message).join(', ') ||
        error.response?.data?.message ||
        'Registration failed';
      toast.error('Registration error: ' + errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = useCallback((field, value) => {
    setFormData(prev => {
      if (field.includes('.')) {
        const [parent, child] = field.split('.');
        return {
          ...prev,
          [parent]: {
            ...prev[parent],
            [child]: value
          }
        };
      }
      return { ...prev, [field]: value };
    });
    if (formErrors[field]) {
      setFormErrors(prev => ({ ...prev, [field]: null }))
    }
  }, [formErrors])

  const handleFormChange = (changes) => {
    setFormData(prev => ({
      ...prev,
      ...changes
    }));
    const changedFields = Object.keys(changes);
    if (changedFields.length > 0) {
      setFormErrors(prev => {
        const newErrors = { ...prev };
        changedFields.forEach(field => delete newErrors[field]);
        return newErrors;
      });
    }
  };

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

  const handleMainSubjectChange = (selectedOptions) => {
    setSelectedMainSubjects(selectedOptions || []);
  }

  const handleElectiveSubjectChange = (selectedOptions) => {
    setSelectedElectiveSubjects(selectedOptions || []);
  }

  const handleRollNumberChange = (e) => {
    const rollNumber = e.target.value
    setFormData((prev) => ({
      ...prev,
      rollNumber,
    }))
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

  const NoOptionsMessage = (props) => {
    return (
      <components.NoOptionsMessage {...props}>
        <span>No matches found</span>
      </components.NoOptionsMessage>
    )
  }

  const [isImporting, setIsImporting] = useState(false)
  const [isDropActive, setIsDropActive] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)

  const onDrop = useCallback((acceptedFiles) => {
    const file = acceptedFiles[0]
    setSelectedFile(file)
    toast.success(`File "${file.name}" selected successfully`)
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls']
    },
    multiple: false,
    onDragEnter: () => setIsDropActive(true),
    onDragLeave: () => setIsDropActive(false)
  })

  const handleImportSubmit = async () => {
    if (!selectedFile) {
      toast.error('Please select a file first');
      return;
    }

    setIsImporting(true);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const headers = getAuthHeaders();
      delete headers.headers['Content-Type'];

      const response = await axios.post(
        '/api/student-registration/import',
        formData,
        headers
      );

      if (response.data) {
        toast.success(
          `Successfully imported ${response.data.summary.successful} students`
        );
        setSelectedFile(null);
      }
    } catch (error) {
      console.error('Import error:', error);
      if (error.response?.data?.errors) {
        // Display validation errors
        error.response.data.errors.forEach(err => {
          toast.error(`Row ${err.row}: ${err.error}`);
        });
      } else if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error('Error importing students');
      }
    } finally {
      setIsImporting(false);
    }
  };

  const generateExcelTemplate = () => {
    try {
      const headerInfo = [
        { id: 'firstName', label: 'First Name*', sample: 'John' },
        { id: 'surName', label: 'Surname*', sample: 'Doe' },
        { id: 'fullName', label: 'Full Name (As per Documents)*', sample: 'John James Doe' },
        { id: 'rollNumber', label: 'Roll Number*', sample: 'CS001' },
        { id: 'universityRollNumber', label: 'University Roll Number*', sample: 'UNI123456' },
        { id: 'universityAdditionalNumber', label: 'University Additional Number', sample: 'ADD123456' },
        { id: 'branch', label: 'Branch*', sample: 'Computer Science' },
        { id: 'year', label: 'Year*', sample: 'First Year' },
        { id: 'division', label: 'Division*', sample: 'A' },
        { id: 'batch', label: 'Batch*', sample: 'A1' },
        { id: 'email', label: 'Email*', sample: 'john.doe@example.com' },
        { id: 'alternateEmails', label: 'Alternate Emails (Comma separated)', sample: 'john.alt@example.com, john.other@example.com' },
        { id: 'mobileNumber', label: 'Mobile Number* (Start with 91)', sample: '919876543210' },
        { id: 'smsNumbers', label: 'SMS Numbers (Comma separated)', sample: '919876543210, 919876543211' },
        { id: 'alternateNumbers', label: 'Alternate Numbers (Comma separated)', sample: '919876543212, 919876543213' },
        { id: 'fatherName', label: 'Father Name', sample: 'James Doe' },
        { id: 'fatherNumbers', label: 'Father Numbers (Comma separated)', sample: '919876543214, 919876543215' },
        { id: 'fatherOccupation', label: 'Father Occupation', sample: 'Engineer' },
        { id: 'motherName', label: 'Mother Name', sample: 'Jane Doe' },
        { id: 'motherNumbers', label: 'Mother Numbers (Comma separated)', sample: '919876543216, 919876543217' },
        { id: 'motherOccupation', label: 'Mother Occupation', sample: 'Doctor' },
        { id: 'dob', label: 'Date of Birth* (YYYY-MM-DD)', sample: '2000-01-01' },
        { id: 'gender', label: 'Gender*', sample: 'Male' },
        { id: 'placeOfBirth', label: 'Place of Birth*', sample: 'Mumbai' },
        { id: 'motherTongue', label: 'Mother Tongue', sample: 'English' },
        { id: 'bloodGroup', label: 'Blood Group', sample: 'O+' },
        { id: 'nationality', label: 'Nationality', sample: 'Indian' },
        { id: 'religion', label: 'Religion', sample: 'Hinduism' },
        { id: 'caste', label: 'Caste', sample: 'General' },
        { id: 'category', label: 'Category', sample: 'General' },
        { id: 'aadharNumber', label: 'Aadhar Number (12 digits)', sample: '123456789012' },
        { id: 'panNumber', label: 'PAN Number', sample: 'ABCDE1234F' },
        { id: 'familyAnnualIncome', label: 'Family Annual Income', sample: '1200000' },
        { id: 'permanentAddress', label: 'Permanent Address*', sample: '123 Main Street, City, State, PIN' },
        { id: 'temporaryAddress', label: 'Temporary Address*', sample: '456 Second Street, City, State, PIN' },
        { id: 'mentor', label: 'Mentor Name*', sample: 'Dr. Smith' },
        { id: 'mainSubjects', label: 'Main Subjects* (Comma separated)', sample: 'Mathematics, Physics, Chemistry' },
        { id: 'electiveSubjects', label: 'Elective Subjects (Comma separated)', sample: 'Computer Science, Electronics' },
        { id: 'password', label: 'Password* (6-12 chars)', sample: 'password123' },
        { id: 'designation', label: 'Designation*', sample: 'Student' },
        { id: 'documentsComplete', label: 'Documents Status', sample: 'pending' },
        { id: 'remarks', label: 'Remarks', sample: 'Sample remarks' }
      ];

      const workbook = XLSX.utils.book_new();
      const headers = headerInfo.map(h => h.label);
      const sampleData = headerInfo.map(h => h.sample);
      const templateWS = XLSX.utils.aoa_to_sheet([headers, sampleData]);

      // Set column widths
      const colWidths = headers.map(h => ({ wch: Math.max(h.length, 15) }));
      templateWS['!cols'] = colWidths;

      XLSX.utils.book_append_sheet(workbook, templateWS, 'Template');

      // Save the workbook
      XLSX.writeFile(workbook, 'student_import_template.xlsx');
      toast.success('Template downloaded successfully');

    } catch (error) {
      console.error('Error generating template:', error);
      toast.error('Error generating template');
    }
  };

  const [showImport, setShowImport] = useState(false)  // Add this state

  return (
    <div className="p-4">
      <CCard className="mb-4">
        <CCardHeader className="d-flex justify-content-between align-items-center cursor-pointer"
          onClick={() => setShowImport(!showImport)}
          style={{ cursor: 'pointer' }}>
          <strong>Import Students</strong>
          <CButton
            color="link"
            className="p-0 text-decoration-none"
          >
            <CIcon
              icon={showImport ? cilArrowCircleTop : cilArrowCircleBottom}
              size="lg"
              className="transition-icon"
            />
          </CButton>
        </CCardHeader>

        <div className={`form-collapse ${showImport ? 'show' : ''}`}
          style={{
            maxHeight: showImport ? '5000px' : '0',
            overflow: 'hidden',
            transition: 'max-height 0.5s ease-in-out'
          }}>
          <CCardBody>
            <div className="d-flex justify-content-between mb-4">
              <div>
                <h5>Before importing:</h5>
                <ul className="text-muted">
                  <li>Download the template for correct format</li>
                  <li>Required fields: Roll Number, University Roll Number, Batch, Branch, Year, Division</li>
                  <li>Follow the sample data format in the template</li>
                </ul>
              </div>
              <CButton
                color="primary"
                variant="outline"
                onClick={generateExcelTemplate}
                className="d-flex align-items-center gap-2"
              >
                <CIcon icon={cilCloudDownload} />
                Download Template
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
                borderColor: selectedFile ? '#2eb85c' : isDragActive ? '#321fdb' : '#999'
              }}
            >
              <input {...getInputProps()} />
              <div className="text-center">
                <CIcon
                  icon={cilCloudUpload}
                  size="3xl"
                  className={`mb-3 ${selectedFile ? 'text-success' : isDragActive ? 'text-primary' : 'text-secondary'
                    }`}
                  style={{
                    width: '64px',
                    height: '64px',
                    transition: 'all 0.3s ease'
                  }}
                />

                {selectedFile ? (
                  <>
                    <h3 className="text-success mb-3">Ready to Import</h3>
                    <div className="file-info p-3 bg-light rounded">
                      <p className="mb-1"><strong>File:</strong> {selectedFile.name}</p>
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
                    <p className="text-muted small">
                      Supported formats: .xlsx, .xls
                    </p>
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
                      <span>Importing...</span>
                    </>
                  ) : (
                    <>
                      <CIcon icon={cilCloudUpload} className="me-2" />
                      <span>Import Students</span>
                    </>
                  )}
                </CButton>
              </div>
            )}
          </CCardBody>
        </div>
      </CCard>

      <CCard>
        <CCardHeader>
          <strong>Create Student</strong>
        </CCardHeader>
        <CCardBody>
          <CForm onSubmit={handleSubmit}>
            <div className="d-flex gap-3 mb-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>First Name</CFormLabel>
                <CFormInput
                  type="text"
                  value={formData.firstName}
                  onChange={(e) => handleInputChange('firstName', e.target.value)}
                  placeholder="Enter first name"
                  required />
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Surname</CFormLabel>
                <CFormInput
                  type="text"
                  value={formData.surName}
                  onChange={(e) => handleInputChange('surName', e.target.value)}
                  placeholder="Enter Surname name"
                  required />
              </div>
            </div>

            <div className="d-flex gap-3 mb-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>Father&apos;s Name</CFormLabel>
                <CFormInput
                  type="text"
                  value={formData.fatherName}
                  onChange={(e) => handleInputChange('fatherName', e.target.value)}
                  placeholder="Enter Father's name" />
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Mother&apos;s Name</CFormLabel>
                <CFormInput
                  type="text"
                  value={formData.motherName}
                  onChange={(e) => handleInputChange('motherName', e.target.value)}
                  placeholder="Enter Mother's name" />
              </div>
            </div>

            <div className="mb-3">
              <CFormLabel>Full Name (As per Marksheet or TC/LC)</CFormLabel>
              <CFormInput
                type="text"
                value={formData.fullName}
                onChange={(e) => handleInputChange('fullName', e.target.value)}
                placeholder="Enter full name"
                required />
            </div>

            <div className="d-flex flex-column gap-3 mb-3">
              <div className="d-flex gap-3">
                <div style={{ flex: 1 }}>
                  <CFormLabel>Date of Birth</CFormLabel>
                  <CFormInput
                    type="date"
                    value={formData.dob}
                    onChange={handleDOBChange}
                    required />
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
                    placeholder="Auto calculated" />
                </div>
              </div>
              <div className="d-flex gap-3 mb-3">
                <div style={{ flex: 1 }}>
                  <CFormLabel>Place of Birth</CFormLabel>
                  <CFormInput
                    type="text"
                    value={formData.placeOfBirth}
                    onChange={(e) => handleInputChange('placeOfBirth', e.target.value)}
                    placeholder="Enter place of birth"
                    required />
                </div>
                <div style={{ flex: 1 }}>
                  <CFormLabel>Mother Tongue</CFormLabel>
                  <CFormInput
                    type="text"
                    value={formData.motherTongue}
                    onChange={(e) => handleInputChange('motherTongue', e.target.value)}
                    placeholder="Enter mother tongue" />
                </div>
              </div>

              <div className="d-flex gap-3 mb-3">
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
              </div>
              <div className="d-flex gap-3">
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
                <div style={{ flex: 1 }}>
                  <CFormLabel>Caste</CFormLabel>
                  <CFormInput
                    type="text"
                    value={formData.caste}
                    onChange={(e) => handleInputChange('caste', e.target.value)}
                    placeholder="Enter caste" />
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
            </div>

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
                  maxLength={12} />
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
                  maxLength={10} />
              </div>
            </div>

            <div className="mb-3">
              <CFormLabel>Student Mobile Number</CFormLabel>
              <CFormInput
                type="text"
                value={formData.mobileNumber}
                onChange={(e) => handlePhoneNumberChange(e, 'mobileNumber')}
                placeholder="91XXXXXXXXXX"
                required />
            </div>

            <div className="mb-3">
              <CFormLabel>Student Alternate Mobile Numbers</CFormLabel>
              <CFormInput
                type="text"
                value={formData.alternateNumbers.join(', ')} // Join array with commas for display
                onChange={(e) => handlePhoneNumberChange(e, 'alternateNumbers')}
                placeholder="91XXXXXXXXXX, 91XXXXXXXXXX" />
            </div>
            <div className="mb-3">
              <CFormLabel> SMS Numbers</CFormLabel>
              <CFormInput
                type="text"
                value={formData.smsNumbers.join(', ')}
                onChange={(e) => {
                  const numbers = e.target.value.split(',').map(num => num.trim()).filter(Boolean);
                  handleFormChange({
                    smsNumbers: numbers
                  });
                }}
                placeholder="Enter SMS numbers separated by commas"
              />
              <CFormText>Add SMS numbers separated by commas</CFormText>
            </div>

            <div className="mb-3">
              <CFormLabel>Father&apos;s Mobile Numbers</CFormLabel>
              <CFormInput
                type="text"
                value={formData.fatherNumbers.join(', ')}
                onChange={(e) => handlePhoneNumberChange(e, 'fatherNumbers')}
                placeholder="91XXXXXXXXXX, 91XXXXXXXXXX" />
            </div>

            <div className="mb-3">
              <CFormLabel>Mother&apos;s Mobile Numbers</CFormLabel>
              <CFormInput
                type="text"
                value={formData.motherNumbers.join(', ')}
                onChange={(e) => handlePhoneNumberChange(e, 'motherNumbers')}
                placeholder="91XXXXXXXXXX, 91XXXXXXXXXX" />
            </div>

            <div className="d-flex gap-3 mb-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>Father&apos;s Occupation</CFormLabel>
                <CFormInput
                  type="text"
                  value={formData.fatherOccupation}
                  onChange={(e) => handleInputChange('fatherOccupation', e.target.value)}
                  placeholder="Enter father's occupation" />
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Mother&apos;s Occupation</CFormLabel>
                <CFormInput
                  type="text"
                  value={formData.motherOccupation}
                  onChange={(e) => handleInputChange('motherOccupation', e.target.value)}
                  placeholder="Enter mother's occupation" />
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Family Annual Income</CFormLabel>
                <CFormInput
                  type="number"
                  value={formData.familyAnnualIncome}
                  onChange={(e) => handleInputChange('familyAnnualIncome', e.target.value)}
                  placeholder="Enter family annual income"
                  min="0" />
              </div>
            </div>

            <div className="mb-3">
              <CFormLabel>Email Address</CFormLabel>
              <CFormInput
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                placeholder="Enter email address"
                required />
            </div>
            <div className="mb-3">
              <CFormLabel>Alternate Emails</CFormLabel>
              <CFormInput
                type="text"
                value={formData.alternateEmails.join(', ')}
                onChange={(e) => {
                  const emails = e.target.value.split(',').map(email => email.trim()).filter(Boolean);
                  handleFormChange({
                    alternateEmails: emails
                  });
                }}
                placeholder="example1@email.com, example2@email.com"
              />
              <CFormText>Add additional email addresses separated by commas</CFormText>
            </div>

            <div className="d-flex gap-3 mb-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>Permanent Address</CFormLabel>
                <CFormTextarea
                  value={formData.permanentAddress}
                  onChange={(e) => handleInputChange('permanentAddress', e.target.value)}
                  rows={3} />
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Temporary Address</CFormLabel>
                <CFormTextarea
                  value={formData.temporaryAddress}
                  onChange={(e) => handleInputChange('temporaryAddress', e.target.value)}
                  rows={3} />
              </div>
            </div>

            <div className="mb-3">
              <CFormLabel>Mentor Faculty </CFormLabel>
              <Select
                value={mentors
                  .filter((mentor) => mentor._id === formData.mentor_id)
                  .map((mentor) => ({
                    value: mentor._id,
                    label: mentor.name,
                  }))[0]}
                onChange={(selected) => handleInputChange('mentor_id', selected ? selected.value : '')}
                options={mentors.map((mentor) => ({
                  value: mentor._id,
                  label: mentor.name,
                }))}
                isClearable
                isSearchable
                placeholder="Search and select mentor..."
                noOptionsMessage={() => 'No matching mentors found'}
                styles={customStyles}
                components={{ NoOptionsMessage }}
              />
            </div>

            <div className="d-flex gap-3 mb-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>University Roll Number</CFormLabel>
                <CFormInput
                  type="text"
                  value={formData.universityRollNumber}
                  onChange={(e) => handleInputChange('universityRollNumber', e.target.value)}
                  placeholder="Enter university roll number"
                  required />
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>University Additional Number</CFormLabel>
                <CFormInput
                  type="text"
                  value={formData.universityAdditionalNumber}
                  onChange={(e) => handleInputChange('universityAdditionalNumber', e.target.value)}
                  placeholder="Enter additional university number" />
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Roll Number</CFormLabel>
                <CFormInput
                  type="text"
                  value={formData.rollNumber}
                  onChange={handleRollNumberChange}
                  placeholder="Enter roll number"
                  required />
              </div>
            </div>

            <div className="d-flex gap-3 mb-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>Password</CFormLabel>
                <CFormInput
                  type="password"
                  value={formData.password}
                  onChange={(e) => handleInputChange('password', e.target.value)}
                  placeholder="Enter password"
                  required />
              </div>
            </div>

            <div className="d-flex gap-3 mb-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>Branch</CFormLabel>
                <Select
                  value={branchOptions.find((option) => option.value === formData.branch_id)}
                  onChange={(selected) => handleInputChange('branch_id', selected?.value || '')}
                  options={branchOptions}
                  isClearable
                  isSearchable
                  placeholder="Search branch..."
                  styles={customStyles}
                  components={{ NoOptionsMessage }} />
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Year</CFormLabel>
                <Select
                  value={yearOptions.find((option) => option.value === formData.year_id)}
                  onChange={(selected) => handleInputChange('year_id', selected?.value || '')}
                  options={yearOptions}
                  isClearable
                  isSearchable
                  placeholder="Search year..."
                  styles={customStyles}
                  components={{ NoOptionsMessage }} />
              </div>
            </div>

            <div className="d-flex gap-3 mb-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>Batch</CFormLabel>
                <Select
                  value={batchOptions.find((option) => option.value === formData.batch_id)}
                  onChange={(selected) => handleInputChange('batch_id', selected?.value || '')}
                  options={batchOptions}
                  isClearable
                  isSearchable
                  placeholder="Search batch..."
                  styles={customStyles}
                  components={{ NoOptionsMessage }} />
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Division</CFormLabel>
                <Select
                  value={divisionOptions.find((option) => option.value === formData.division_id)}
                  onChange={(selected) => handleInputChange('division_id', selected?.value || '')}
                  options={divisionOptions}
                  isClearable
                  isSearchable
                  placeholder="Search division..."
                  styles={customStyles}
                  components={{ NoOptionsMessage }} />
              </div>
            </div>

            <div className="d-flex gap-3 mb-3">
              <div style={{ flex: 1 }}>
                <CFormLabel>Designation *</CFormLabel>
                <Select
                  value={designationOptions.find(option => option.value === formData.designation_id)}
                  onChange={(selected) => {
                    console.log('Selected designation:', selected);
                    handleInputChange('designation_id', selected?.value || '');
                  }}
                  options={designationOptions}
                  isSearchable
                  required
                  placeholder="Select designation..."
                  noOptionsMessage={() => 'No designations found'}
                  styles={{
                    ...customStyles,
                    control: (base) => ({
                      ...base,
                      minHeight: '38px',
                      border: formErrors.designation_id ? '1px solid red' : base.border
                    })
                  }}
                />
                {designationOptions.length === 0 && (
                  <div className="text-muted small mt-1">Loading designations...</div>
                )}
                {formErrors.designation_id && (
                  <div className="text-danger small mt-1">{formErrors.designation_id}</div>
                )}
              </div>
              <div style={{ flex: 1 }}>
                <CFormLabel>Documents Status</CFormLabel>
                <CFormSelect
                  value={formData.documentsComplete}
                  onChange={(e) => handleInputChange('documentsComplete', e.target.value)}
                  required
                >
                  <option value="completed">Completed</option>
                  <option value="pending">Pending</option>
                </CFormSelect>
              </div>
            </div>

            <div className="mb-3">
              <CFormLabel>Remarks</CFormLabel>
              <CFormTextarea
                value={formData.remarks}
                onChange={(e) => handleInputChange('remarks', e.target.value)}
                placeholder="Enter any remarks or comments"
                rows={3}
                style={{ resize: 'none' }}
              />
            </div>


            <div className="mb-3">
              <CFormLabel>Main Subjects *</CFormLabel>
              <Select
                isMulti
                value={selectedMainSubjects}
                onChange={handleMainSubjectChange}
                options={subjects.main?.map((subject) => ({
                  value: subject._id,
                  label: subject.name,
                })) || []}
                isClearable
                isSearchable
                placeholder="Search and select main subjects..."
                styles={customStyles}
                components={{ NoOptionsMessage }} />
            </div>

            <div className="mb-3">
              <CFormLabel>Elective Subjects</CFormLabel>
              <Select
                isMulti
                value={selectedElectiveSubjects}
                onChange={handleElectiveSubjectChange}
                options={subjects.elective?.map((subject) => ({
                  value: subject._id,
                  label: subject.name,
                })) || []}
                isClearable
                isSearchable
                placeholder="Search and select elective subjects..."
                styles={customStyles}
                components={{ NoOptionsMessage }}
              />
            </div>

            <div className="d-flex justify-content-end">
              <CButton
                type="submit"
                color="primary"
                disabled={isLoading || Object.keys(formErrors).length > 0}
              >
                {isLoading ? (
                  <>
                    <CSpinner size="sm" className="me-2" />
                    Creating...
                  </>
                ) : (
                  'Create Student'
                )}
              </CButton>
            </div>

          </CForm>

        </CCardBody>
      </CCard >

      <style>
        {`
          .form-collapse {
            transition: max-height 0.5s ease-in-out;
          }

          .form-collapse.show {
            max-height: 5000px;
          }

          .transition-icon {
            transition: transform 0.3s ease;
          }

          .cursor-pointer {
            cursor: pointer;
          }

          .cursor-pointer:hover {
            background-color: rgba(0, 0, 0, 0.02);
          }
        `}
      </style>
    </div >
  )
}


export default CreateStudent
