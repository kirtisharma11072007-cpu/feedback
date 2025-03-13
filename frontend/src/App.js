import React, { Suspense, useEffect } from 'react'
import { BrowserRouter, Route, Routes, Navigate, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { useAuth } from './components/StudentContext'

import { useColorModes } from '@coreui/react'
import './scss/style.scss'

import './scss/examples.scss'
import { StudentProvider } from './components/StudentContext'
import LoginSelection from './components/LoginSelection'
import { ToastContainer } from 'react-toastify'

// Containers
const DefaultLayout = React.lazy(() => import('./layout/DefaultLayout'))

// Pages
const Login = React.lazy(() => import('./components/Login'))
const FeedbackFormWrapper = React.lazy(() => import('./components/FeedbackFormWrapper'))
const StudentForm = React.lazy(() => import('./components/StudentDetails'))
const SubjectSelection = React.lazy(() => import('./components/SubjectSelection'))
const ThankYouPage = React.lazy(() => import('./components/ThankYou'))

const loading = (
  <div className="pt-3 text-center">
    <div className="sk-spinner sk-spinner-pulse"></div>
  </div>
)

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }
  return children
}

const PublicRoute = ({ children }) => {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  if (isAuthenticated) {
    return <Navigate to={location.state?.from?.pathname || '/dashboard'} replace />
  }
  return children
}

const App = () => {
  const { isColorModeSet, setColorMode } = useColorModes('coreui-free-react-admin-template-theme')
  const storedTheme = useSelector((state) => state.theme)

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.href.split('?')[1])
    const theme = urlParams.get('theme') && urlParams.get('theme').match(/^[A-Za-z0-9\s]+/)[0]
    if (theme) {
      setColorMode(theme)
    }

    if (isColorModeSet()) {
      return
    }

    setColorMode(storedTheme)
  }, [])

  return (
    <BrowserRouter>
      <StudentProvider>
        <Suspense fallback={loading}>
          <Routes>
            <Route path="/" element={<Navigate to="/login" />} />
            <Route path="/select-login" element={<LoginSelection />} />
            <Route
              path="/login"
              element={
                <PublicRoute>
                  <Login />
                </PublicRoute>
              }
            />
            <Route path="/student-form" element={<StudentForm />} />
            <Route path="/subject-selection" element={<SubjectSelection />} />
            <Route path="/thank-you" element={<ThankYouPage />} />
            <Route
              path="/feedback"
              element={
                <Suspense fallback={loading}>
                  <FeedbackFormWrapper />
                </Suspense>
              }
            />
            <Route
              path="/*"
              element={
                <ProtectedRoute>
                  <DefaultLayout />
                </ProtectedRoute>
              }
            />
          </Routes>
          <ToastContainer position="top-right" autoClose={3000} />
        </Suspense>
      </StudentProvider>
    </BrowserRouter>
  )
}

export default App
