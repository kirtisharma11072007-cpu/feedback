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
  cilCloudDownload,  // Add this import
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
    smsNumbers: [], // Change this from smsNumber to smsNumbers
    alternateNumbers: [],
    fatherNumbers: [],
    motherNumbers: [],
    fatherOccupation: "",
    motherOccupation: "",
    familyAnnualIncome: "",
    email: "",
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
    username: "",
    password: "",
    designation_id: "",
    documentsComplete: "pending", // Changed from empty string to 'pending' as default
    remarks: "",
    subjects: {
      main: [],
      elective: []
    },
    suggestedUsernames: [],
  })

  const [usernameStatus, setUsernameStatus] = useState({
    isChecking: false,
    isAvailable: null,
    message: ''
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

  // Add religion options
  const religions = [
    { value: 'Hinduism', label: 'Hinduism' },
    { value: 'Islam', label: 'Islam' },
    { value: 'Christianity', label: 'Christianity' },
    { value: 'Sikhism', label: 'Sikhism' },
    { value: 'Buddhism', label: 'Buddhism' },
    { value: 'Jainism', label: 'Jainism' },
    { value: 'Other', label: 'Other' },
  ]

  // Add blood group options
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

  // Remove hardcoded options and add new states
  const [branchOptions, setBranchOptions] = useState([])
  const [divisionOptions, setDivisionOptions] = useState([])
  const [batchOptions, setBatchOptions] = useState([])
  const [yearOptions, setYearOptions] = useState([])
  const [designationOptions, setDesignationOptions] = useState([])

  // Update the getAuthHeaders function to handle missing tokens
  const getAuthHeaders = () => {
    const token = localStorage.getItem('token')?.trim() // Add trim() to remove any whitespace
    if (!token) {
      toast.error('Authentication token missing. Please login again.')
      // You might want to redirect to login page here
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

  // Add useEffect to fetch mentors
  useEffect(() => {
    const fetchMentors = async () => {
      const data = await makeAuthenticatedRequest('/api/teachers')
      if (data) {
        setMentors(data)
      }
    }
    fetchMentors()
  }, [])

  // Update the useEffect that fetches subjects to sort them by type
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

  // Add new useEffect hooks to fetch data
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
    const value = e.target.value;
    setFormData(prev => ({
      ...prev,
      [field]: field === 'mobileNumber' ? value : value.split(',').map(num => num.trim()).filter(num => num)
    }));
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
    smsNumbers: [], // Change this from smsNumber to smsNumbers
    alternateNumbers: [],
    fatherNumbers: [],
    motherNumbers: [],
    fatherOccupation: "",
    motherOccupation: "",
    familyAnnualIncome: "",
    email: "",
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
    username: "",
    password: "",
    designation_id: "",
    documentsComplete: "pending", // Changed from empty string to 'pending' as default
    remarks: "",
    subjects: {
      main: [],
      elective: []
    },
    suggestedUsernames: [],
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Validate roll numbers first
      if (!formData.rollNumber?.toString().trim()) {
        toast.error('Roll number is required');
        setIsLoading(false);
        return;
      }

      if (!formData.universityRollNumber?.toString().trim()) {
        toast.error('University roll number is required');
        setIsLoading(false);
        return;
      }

      const { suggestedUsernames, subjects, ...studentData } = formData;

      // Convert roll numbers to strings and trim
      studentData.rollNumber = studentData.rollNumber.toString().trim();
      studentData.universityRollNumber = studentData.universityRollNumber.toString().trim();

      if (!studentData.documentsComplete) {
        studentData.documentsComplete = "pending";
      }

      // Validate required fields
      if (!studentData.rollNumber?.trim()) {
        throw new Error('Roll number is required');
      }
      if (!studentData.universityRollNumber?.trim()) {
        throw new Error('University roll number is required');
      }

      // Validate that at least one subject is selected
      const subject_ids = [
        ...selectedMainSubjects.map(subject => subject.value),
        ...selectedElectiveSubjects.map(subject => subject.value)
      ];

      if (subject_ids.length === 0) {
        toast.error('Please select at least one subject');
        setIsLoading(false);
        return;
      }

      studentData.subject_ids = subject_ids;
      studentData.smsNumbers = [studentData.mobileNumber];

      console.log('Sending student data:', studentData);

      const response = await axios.post(
        "/api/students/register",
        studentData,
        getAuthHeaders()
      );

      if (response.data) {
        console.log('Student registration successful:', response.data);
        toast.success("Student registered successfully");

        // Reset form to initial state
        setFormData(initialFormState);
        setSelectedMainSubjects([]);
        setSelectedElectiveSubjects([]);
        setSelectedFile(null);
        setFormErrors({});

        // Reset other states if needed
        setUsernameStatus({
          isChecking: false,
          isAvailable: null,
          message: ''
        });
      }
    } catch (error) {
      console.error('Registration error:', error);

      // Handle specific error cases
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else if (error.response?.data?.errors) {
        // Handle validation errors
        error.response.data.errors.forEach(err => {
          toast.error(err.msg || err.message);
        });
      } else if (error.message) {
        toast.error(error.message);
      } else {
        toast.error('Failed to register student. Please try again.');
      }

      // Handle specific field errors if they exist
      if (error.response?.data?.fields) {
        setFormErrors(error.response.data.fields);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Optimized input handlers with validation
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
    // Clear error when user starts typing
    if (formErrors[field]) {
      setFormErrors(prev => ({ ...prev, [field]: null }))
    }
  }, [formErrors])

  const handleFormChange = (changes) => {
    setFormData(prev => ({
      ...prev,
      ...changes
    }));
  };

  // Calculate age from DOB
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

  // Handle DOB change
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

  const generateUsernameSuggestions = (firstName, surName, rollNumber) => {
    if (!firstName || !surName || !rollNumber) return []

    const suggestions = [
      `${firstName.toLowerCase()}_${rollNumber}`,
      `${firstName.toLowerCase()}${surName.toLowerCase()}`,
      `${firstName.charAt(0).toLowerCase()}${surName.toLowerCase()}${rollNumber}`,
      `${rollNumber}_${firstName.toLowerCase()}`,
      `${firstName.toLowerCase()}${surName.charAt(0).toLowerCase()}${rollNumber}`,
    ]

    return suggestions.map((s) => s.replace(/\s+/g, ''))
  }

  const handleRollNumberChange = (e) => {
    const rollNumber = e.target.value
    const suggestions = generateUsernameSuggestions(
      formData.firstName,
      formData.surName,
      rollNumber,
    )

    setFormData((prev) => ({
      ...prev,
      rollNumber,
      suggestedUsernames: suggestions,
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

  // Add this function to check username availability
  const checkUsernameAvailability = async (username) => {
    if (!username) {
      setUsernameStatus({
        isChecking: false,
        isAvailable: null,
        message: ''
      });
      return;
    }

    setUsernameStatus(prev => ({ ...prev, isChecking: true }));
    try {
      const response = await axios.get(
        `/api/students/check-username/${username}`, // Updated URL
        getAuthHeaders()
      );

      setUsernameStatus({
        isChecking: false,
        isAvailable: response.data.isAvailable,
        message: response.data.message
      });
    } catch (error) {
      console.error('Error checking username:', error);
      setUsernameStatus({
        isChecking: false,
        isAvailable: null,
        message: 'Error checking username availability'
      });
    }
  };

  const debouncedCheckUsername = React.useCallback(
    debounce((username) => checkUsernameAvailability(username), 500),
    []
  )

  const handleUsernameChange = (e) => {
    const value = e.target.value
    setFormData(prev => ({ ...prev, username: value }))
    debouncedCheckUsername(value)
  }

  const [showCustomUsername, setShowCustomUsername] = useState(false)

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

      const response = await axios.post(
        '/api/student-registration/import',
        formData,
        {
          headers: {
            ...getAuthHeaders().headers,
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      if (response.data.summary) {
        toast.success(`Successfully imported ${response.data.summary.successful} students`);
      }

    } catch (error) {
      console.error('Import error:', error.response?.data);

      if (error.response?.data?.errors) {
        // Group errors by type for better display
        const errorsByType = error.response.data.errors.reduce((acc, err) => {
          const type = err.error.startsWith('Missing required fields') ? 'missing' : 'other';
          if (!acc[type]) acc[type] = [];
          acc[type].push(err);
          return acc;
        }, {});

        // Show missing fields errors in a consolidated way
        if (errorsByType.missing) {
          const affectedRows = errorsByType.missing.map(err => err.row).join(', ');
          const missingFields = [...new Set(
            errorsByType.missing.map(err =>
              err.error.replace('Missing required fields: ', '').split(', ')
            ).flat()
          )].join(', ');

          toast.error(
            <div>
              <strong>Missing Required Fields</strong>
              <br />
              Fields: {missingFields}
              <br />
              Rows affected: {affectedRows}
            </div>,
            { autoClose: false }
          );
        }

        // Show other errors individually
        if (errorsByType.other) {
          errorsByType.other.forEach(err => {
            toast.error(
              <div>
                <strong>Row {err.row}:</strong> {err.error}
              </div>,
              { autoClose: 7000 }
            );
          });
        }
      } else if (error.response?.data?.duplicates) {
        toast.error(error.response.data.message);

        error.response.data.duplicates.forEach(duplicate => {
          toast.error(
            <div>
              <strong>{duplicate.field === 'database' ? 'Database Conflict' : `Duplicate ${duplicate.field}`}</strong>
              <br />
              Rows affected: {duplicate.rows.join(', ')}
              <br />
              Value: {duplicate.value}
            </div>,
            { autoClose: 7000 }
          );
        });

        if (error.response.data.summary) {
          toast.warn(
            <div>
              <strong>Duplicate Summary:</strong>
              <br />
              Total duplicates: {error.response.data.summary.totalDuplicates}
              <br />
              Affected rows: {error.response.data.summary.affectedRows.join(', ')}
            </div>,
            { autoClose: false }
          );
        }
      } else {
        toast.error(error.response?.data?.message || 'Error importing students');
      }
    } finally {
      setIsImporting(false);
      setSelectedFile(null);
    }
  };

  const generateExcelTemplate = () => {
    try {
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
        'fatherNumbers',
        'motherNumbers',
        'fatherOccupation',
        'motherOccupation',
        'familyAnnualIncome',
        'email',
        'permanentAddress',
        'temporaryAddress',
        'mentor',
        'universityRollNumber',
        'universityAdditionalNumber',
        'rollNumber',
        'branch',
        'year',
        'batch',
        'division',
        'designation',
        'username',
        'password',
        'documentsComplete',
        'remarks',
        'mainSubjects',
        'electiveSubjects'
      ];

      const sampleRow = [
        'John',           // firstName*
        'Doe',            // surName*
        'James',          // fatherName*
        'Jane',           // motherName
        'John James Doe', // fullName
        '2000-01-01',    // dob
        'Male',          // gender
        '23',            // age
        'New York',      // placeOfBirth
        'English',       // motherTongue
        'O+',           // bloodGroup
        'Indian',       // nationality
        'Christianity', // religion
        'General',      // caste
        'General',      // category
        '123456789012', // aadharNumber
        'ABCDE1234F',   // panNumber
        '919876543210', // mobileNumber
        '919876543211', // alternateNumbers
        '919876543212', // fatherNumbers
        '919876543213', // motherNumbers
        'Engineer',     // fatherOccupation
        'Doctor',       // motherOccupation
        '1200000',      // familyAnnualIncome
        'john.doe@example.com', // email
        '123 Main St',   // permanentAddress
        '456 Second St', // temporaryAddress
        'Mrs. Anubha',   // mentor
        'UNI123456',     // universityRollNumber
        'ADD123456',     // universityAdditionalNumber
        'ROLL123',       // rollNumber
        'Mechanical Engineering', // branch
        '1st Year',      // year
        'A1',            // batch
        'A',             // division
        'Student',       // designation
        'johndoe123',    // username
        'password123',   // password
        'pending',       // documentsComplete
        'Sample remarks', // remarks
        'Data Structures And Algorithms,Database Managaement System', // mainSubjects
        'Cloud Computing' // electiveSubjects
      ];

      const workbook = XLSX.utils.book_new();
      const worksheet = XLSX.utils.aoa_to_sheet([headers, sampleRow]);

      // Add note about required fields
      worksheet['!cols'] = headers.map(() => ({ wch: 15 })); // Set column width
      const requiredFields = [

      ];


      const wsName = "Template";
      XLSX.utils.book_append_sheet(workbook, worksheet, wsName);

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
          <CCardBody className="p-4">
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
                      Importing...
                    </>
                  ) : (
                    <>
                      <CIcon icon={cilCloudUpload} className="me-2" />
                      Import Students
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
            {/* First Name and Surname side by side */}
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
              <CFormLabel> SMS Number</CFormLabel>
              <CFormInput
                type="text"
                value={formData.mobileNumber}
                onChange={(e) => handlePhoneNumberChange(e, 'mobileNumber')}
                placeholder="91XXXXXXXXXX, 91XXXXXXXXXX"
                required />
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
                  rows={3}/>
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
                <CFormLabel>Username</CFormLabel>
                <div className="d-flex align-items-center gap-2">
                  {showCustomUsername ? (
                    <CFormInput
                      type="text"
                      value={formData.username}
                      onChange={handleUsernameChange}
                      placeholder="Enter custom username"
                      required />
                  ) : (
                    <CFormSelect
                      value={formData.username}
                      onChange={(e) => {
                        handleUsernameChange(e)
                        debouncedCheckUsername(e.target.value)
                      }}
                      required
                    >
                      <option value="">Select a suggested username</option>
                      {(formData.suggestedUsernames || []).map((username, index) => (
                        <option key={index} value={username}>
                          {username}
                        </option>
                      ))}
                    </CFormSelect>
                  )}
                  <CButton
                    color="light"
                    size="sm"
                    onClick={() => setShowCustomUsername(!showCustomUsername)}
                    title={showCustomUsername ? "Show suggestions" : "Enter custom username"}
                  >
                    <CIcon icon={cilPencil} size="sm" />
                  </CButton>
                </div>
                {usernameStatus.isChecking && (
                  <div className="text-info mt-1">
                    <CSpinner size="sm" /> Checking availability...
                  </div>
                )}
                {!usernameStatus.isChecking && usernameStatus.message && (
                  <div className={`mt-1 ${usernameStatus.isAvailable ? 'text-success' : 'text-danger'}`}>
                    {usernameStatus.message}
                  </div>
                )}
              </div>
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

            {/* Designation and Documents Status in one line */}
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
