import React, { useState, useEffect } from 'react'
import { useAuth } from './StudentContext'
import FeedbackForm from './FeedbackForm'
import { AppSidebar, AppFooter, AppHeader } from './index'
import axios from '../utils'
import { toast } from 'react-toastify'

const FeedbackFormWrapper = () => {
  const { isAuthenticated, studentDetails, setStudentDetails } = useAuth()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const loadStudentDetails = async () => {
      try {
        setLoading(true)
        console.log('Loading student details, auth status:', isAuthenticated)

        if (!isAuthenticated) {
          setLoading(false)
          return
        }

        const token = localStorage.getItem('token')
        if (!token) {
          throw new Error('No auth token found')
        }

        const response = await axios.get('/api/student/subjects', {
          headers: { Authorization: `Bearer ${token}` }
        })

        console.log('Student details response:', response.data)

        if (!response.data || !response.data.branch) {
          throw new Error('Invalid student data received')
        }

        setStudentDetails(response.data)
      } catch (err) {
        console.error('Error loading student details:', err)
        const errorMsg = err.response?.data?.message || err.message
        setError(errorMsg)
        toast.error(errorMsg)
      } finally {
        setLoading(false)
      }
    }

    loadStudentDetails()
  }, [isAuthenticated, setStudentDetails])

  // Show loading state with more details
  if (loading) {
    return (
      <div className="text-center p-5">
        <div className="spinner-border text-primary mb-3" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p>Loading student details...</p>
        <small className="text-muted">
          {isAuthenticated ? 'Fetching your information...' : 'Checking authentication...'}
        </small>
      </div>
    )
  }

  // Show error state
  if (error) {
    return (
      <div className="alert alert-danger m-4">
        <h5>Error Loading Feedback Form</h5>
        <p>{error}</p>
        <button
          className="btn btn-outline-danger btn-sm"
          onClick={() => window.location.reload()}
        >
          Try Again
        </button>
      </div>
    )
  }

  return (
    <div>
      {isAuthenticated && <AppSidebar />}
      <div className="wrapper d-flex flex-column min-vh-100 bg-light">
        {isAuthenticated && <AppHeader />}
        <div className="body flex-grow-1 px-3">
          <FeedbackForm />
        </div>
        {isAuthenticated && <AppFooter />}
      </div>
    </div>
  )
}

export default FeedbackFormWrapper
