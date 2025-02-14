import React, { createContext, useContext, useState, useEffect } from 'react'
import PropTypes from 'prop-types'
import axios from '../utils' // Import axios instance

export const StudentContext = createContext()

export const StudentProvider = ({ children }) => {
  const [studentDetails, setStudentDetails] = useState({
    name: '',
    rollNo: '',
    universityRollNo: '',
    branch: '',
    branchName: '', // Add branchName
    batch: '',
    batchName: '', // Add batchName
    year: '',
    yearName: '', // Add yearName
    division: '',
    divisionName: '', // Add divisionName
    subjects: {
      main: [],
      elective: [],
    },
  })

  const [user, setUser] = useState(null)
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    const token = localStorage.getItem('token')
    const storedUser = localStorage.getItem('user')
    return !!(token && storedUser)
  })

  useEffect(() => {
    const storedUserData = localStorage.getItem('user')
    if (storedUserData) {
      try {
        const storedUser = JSON.parse(storedUserData)
        setUser(storedUser)
        setIsAuthenticated(true)
      } catch (error) {
        console.error('Error parsing user data from localStorage:', error)
        localStorage.removeItem('user') // Clear invalid data
        setIsAuthenticated(false)
      }
    }
  }, [])

  const resetStudentDetails = () => {
    setStudentDetails({
      name: '',
      rollNo: '',
      universityRollNo: '',
      branch: '',
      branchName: '', // Reset branchName
      batch: '',
      batchName: '', // Reset batchName
      year: '',
      yearName: '', // Reset yearName
      division: '',
      divisionName: '', // Reset divisionName
      subjects: {
        main: [],
        elective: [],
      },
    })
  }

  const [authState, setAuthState] = useState({
    token: localStorage.getItem('token') || null,
    email: null,
  })

  const login = ({ token, email }) => {
    setAuthState({ token, email })
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify({ email }))
    setIsAuthenticated(true)
  }

  const logout = () => {
    setAuthState({ token: null, email: null })
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setIsAuthenticated(false)
  }

  const clearAll = () => {
    setStudentDetails({
      name: '',
      rollNo: '',
      universityRollNo: '',
      branch: '',
      branchName: '',
      batch: '',
      batchName: '',
      year: '',
      yearName: '',
      division: '',
      divisionName: '',
      subjects: {
        main: [],
        elective: [],
      },
    })
    setIsAuthenticated(false)
    setUser(null)
    setAuthState({ token: null, email: null })
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }

  return (
    <StudentContext.Provider
      value={{
        studentDetails,
        setStudentDetails,
        resetStudentDetails,
        isAuthenticated,
        user,
        authState,
        login,
        logout,
        clearAll, // Add the new clearAll function
      }}
    >
      {children}
    </StudentContext.Provider>
  )
}

StudentProvider.propTypes = {
  children: PropTypes.node.isRequired,
}

export const useAuth = () => useContext(StudentContext)

export default StudentContext
