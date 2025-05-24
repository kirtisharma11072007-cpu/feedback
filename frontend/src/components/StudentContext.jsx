import React, { createContext, useContext, useState, useEffect } from 'react'
import PropTypes from 'prop-types'
import axios from '../utils'

export const StudentContext = createContext()

export const StudentProvider = ({ children }) => {
  const [studentDetails, setStudentDetails] = useState({
    _id: '',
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
    branch_id: null,
    year_id: null,
    division_id: null,
    batch_id: null,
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
    const storedUserData = localStorage.getItem('studentDetails')
    if (storedUserData) {
      try {
        const storedDetails = JSON.parse(storedUserData)
        setStudentDetails(storedDetails)
      } catch (error) {
        console.error('Error parsing student data from localStorage:', error)
        localStorage.removeItem('studentDetails')
      }
    }
  }, [])

  const resetStudentDetails = () => {
    setStudentDetails({
      _id: '',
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
      branch_id: null,
      year_id: null,
      division_id: null,
      batch_id: null,
      subjects: {
        main: [],
        elective: [],
      },
    })
  }

  const [authState, setAuthState] = useState(() => ({
    token: localStorage.getItem('token') || null,
    email: null,
  }))

  const login = ({ token, email }) => {
    setAuthState({ token, email })
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify({ email }))
    setIsAuthenticated(true)
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    localStorage.removeItem('studentDetails')
    setAuthState({ token: null, email: null })
    setIsAuthenticated(false)
    resetStudentDetails()
  }

  const clearAll = () => {
    resetStudentDetails()
    setIsAuthenticated(false)
    setUser(null)
    setAuthState({ token: null, email: null })
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    localStorage.removeItem('studentDetails')
  }

  useEffect(() => {
    const token = localStorage.getItem('token')
    const storedUser = localStorage.getItem('user')

    if (token && storedUser) {
      setIsAuthenticated(true)
    } else {
      setIsAuthenticated(false)
    }
  }, []) // Only run once on mount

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
        clearAll,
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
