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
  CAlert,
  CModal,
  CModalHeader,
  CModalBody,
  CFormTextarea,
  CModalFooter,
  CTable,
  CTableHead,
  CTableRow,
  CTableHeaderCell,
  CTableBody,
  CTableDataCell,
  CFormSelect,
} from '@coreui/react'
import { toast } from 'react-toastify'
import Select, { components } from 'react-select'
import { cilPencil } from '@coreui/icons'
import CIcon from '@coreui/icons-react'

// Define debounce utility function before the component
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
    surName: "", // Changed from surname to surName to match backend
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
    alternateNumbers: [],
    fatherNumbers: [],
    motherNumbers: [],
    fatherOccupation: "",
    motherOccupation: "",
    familyAnnualIncome: "",
    email: "",
    permanentAddress: "",  // Changed to match backend model
    temporaryAddress: "",  // Changed to match backend model
    mentor_id: "",
    universityRollNumber: "",
    universityAdditionalNumber: "",
    rollNumber: "",
    branch_id: "", // Changed from branch to branch_id
    year_id: "",   // Changed from year to year_id
    batch_id: "",  // Changed from batch to batch_id
    division_id: "", // Changed from division to division_id
    username: "",
    password: "",
    designation_id: "", // Changed from designation to designation_id
    documentsComplete: "pending", // Set default value
    remarks: "",
    subjects: {
      main: [],
      elective: []
    },
    suggestedUsernames: [], // Add this line to initialize the array
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [usernameStatus, setUsernameStatus] = useState({
    isChecking: false,
    isAvailable: null,
    message: ''
  })
  const [isEditingUsername, setIsEditingUsername] = useState(false)

  const categories = [
    { value: 'general', label: 'General' },
    { value: 'obc', label: 'OBC' },
    { value: 'sc', label: 'SC' },
    { value: 'st', label: 'ST' },
    { value: 'I A', label: 'I A' },
    { value: 'I B', label: 'I B' },
    { value: 'II A', label: 'II A' },
    { value: 'II B', label: 'II B' },
    { value: 'III A', label: 'III A' },
    { value: 'III B', label: 'III B' },
    { value: 'other', label: 'Other' },
  ]

  // Add religion options
  const religions = [
    { value: 'hinduism', label: 'Hinduism' },
    { value: 'islam', label: 'Islam' },
    { value: 'christianity', label: 'Christianity' },
    { value: 'sikhism', label: 'Sikhism' },
    { value: 'buddhism', label: 'Buddhism' },
    { value: 'jainism', label: 'Jainism' },
    { value: 'other', label: 'Other' },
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
      const data = await makeAuthenticatedRequest('http://localhost:5000/api/registers/teachers')
      if (data) {
        setMentors(data)
      }
    }
    fetchMentors()
  }, [])

  // Update the useEffect that fetches subjects to sort them by type
  useEffect(() => {
    const fetchSubjects = async () => {
      const data = await makeAuthenticatedRequest('http://localhost:5000/api/subjects')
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
      const data = await makeAuthenticatedRequest('http://localhost:5000/api/branches')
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
      const data = await makeAuthenticatedRequest('http://localhost:5000/api/divisions')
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
        const response = await axios.get('http://localhost:5000/api/batches', getAuthHeaders())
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
      const data = await makeAuthenticatedRequest('http://localhost:5000/api/years')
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
          'http://localhost:5000/api/designations',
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      // Create a copy of formData without suggestedUsernames
      const { suggestedUsernames, ...studentData } = formData;

      // Add subjects to the cleaned data
      studentData.subjects = {
        main: selectedMainSubjects.map(subject => ({
          subject_id: subject.value,
          subject_name: subject.label
        })),
        elective: selectedElectiveSubjects.map(subject => ({
          subject_id: subject.value,
          subject_name: subject.label
        }))
      };

      const response = await axios.post(
        "http://localhost:5000/api/student-registration/register",
        studentData,
        getAuthHeaders()
      );

      if (response.data) {
        toast.success("Student registered successfully");
        // Reset form (keep the suggestedUsernames array in the reset)
        setFormData({
          firstName: "",
          surName: "", // Changed from surname to surName to match backend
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
          alternateNumbers: [],
          fatherNumbers: [],
          motherNumbers: [],
          fatherOccupation: "",
          motherOccupation: "",
          familyAnnualIncome: "",
          email: "",
          permanentAddress: "",  // Changed to match backend model
          temporaryAddress: "",  // Changed to match backend model
          mentor_id: "",
          universityRollNumber: "",
          universityAdditionalNumber: "",
          rollNumber: "",
          branch_id: "", // Changed from branch to branch_id
          year_id: "",   // Changed from year to year_id
          batch_id: "",  // Changed from batch to batch_id
          division_id: "", // Changed from division to division_id
          username: "",
          password: "",
          designation: "",
          documentsComplete: "pending", // Set default value
          remarks: "",
          subjects: {
            main: [],
            elective: []
          },
          suggestedUsernames: [], // Keep this in the local state
        });
        setSelectedMainSubjects([]);
        setSelectedElectiveSubjects([]);
      }
    } catch (error) {
      const errorMessage = error.response?.data?.details?.join(', ') ||
        error.response?.data?.message ||
        "Error creating student";
      toast.error(errorMessage);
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

  // Add subject selection handlers
  const handleMainSubjectChange = (selectedOptions) => {
    const mainSubjects = selectedOptions.map((option) => ({
      subject_id: option.value,
      subject_name: option.label,
    }))
    setSelectedMainSubjects(selectedOptions)
    setFormData((prev) => ({
      ...prev,
      subjects: {
        ...prev.subjects,
        main: mainSubjects,
      },
    }))
  }

  const handleElectiveSubjectChange = (selectedOptions) => {
    const electiveSubjects = selectedOptions.map((option) => ({
      subject_id: option.value,
      subject_name: option.label,
    }))
    setSelectedElectiveSubjects(selectedOptions)
    setFormData((prev) => ({
      ...prev,
      subjects: {
        ...prev.subjects,
        elective: electiveSubjects,
      },
    }))
  }

  // Add function to generate username suggestions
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
      // Update to use the correct endpoint
      const response = await axios.get(
        `http://localhost:5000/api/student-registration/check-username/${username}`,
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

  return (
    <div className="p-4">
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

            {/* Stack DOB, Gender, Age, Religion, Caste, Category in one line */}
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
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="transgender">Transgender</option>
                    <option value="prefer_not_to_say">Prefer not to say</option>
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
                    <option value="indian">Indian</option>
                    <option value="foreigner">Foreigner</option>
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

            {/* Add Aadhar and PAN fields after personal details */}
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

            {/* Replace the separate occupation and income fields with this single row */}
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

            {/* Replace existing address section with this enhanced version */}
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
              <CFormLabel>Mentor Faculty *</CFormLabel>
              <Select
                value={mentors.find((mentor) => mentor._id === formData.mentor_id)}
                onChange={(selected) => handleInputChange('mentor_id', selected.value)}
                options={mentors.map((mentor) => ({
                  value: mentor._id,
                  label: mentor.name,
                }))}
                isClearable
                isSearchable
                placeholder="Search and select mentor..."
                noOptionsMessage={() => 'No matching mentors found'}
                styles={customStyles}
                components={{ NoOptionsMessage }} />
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

            {/* Username and Password in one line */}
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
                        // Check availability when a suggestion is selected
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

            {/* Branch and Year in one line */}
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

            {/* Batch and Division in one line */}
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

            {/* Remarks */}
            <div className="mb-3">
              <CFormLabel>Remarks</CFormLabel>
              <CFormTextarea
                value={formData.remarks}
                onChange={(e) => handleInputChange('remarks', e.target.value)}
                placeholder="Enter any remarks or comments"
                rows={3}
                style={{ resize: 'none' }} />
            </div>

            {/* Main and Elective Subjects */}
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

            <CButton type="submit" color="primary" disabled={isLoading || Object.keys(formErrors).length > 0}></CButton>            {isLoading ? <CSpinner size="sm" /> : 'Create Student'}
          </CForm>
        </CCardBody>
      </CCard>
    </div>

  )
}

export default CreateStudent
