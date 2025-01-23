import React, { Suspense, useEffect } from 'react'
import { BrowserRouter, Route, Routes, Navigate, createRoutesFromElements } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { useAuth } from './components/StudentContext'

import { CSpinner, useColorModes } from '@coreui/react'
import './scss/style.scss'

import './scss/examples.scss'
import { StudentProvider } from './components/StudentContext'
import LoginSelection from './components/LoginSelection'
import { ToastContainer } from 'react-toastify'

// Containers
const DefaultLayout = React.lazy(() => import('./layout/DefaultLayout'))

// Pages
const Login = React.lazy(() => import('./components/Login'))
const FeedbackForm = React.lazy(() => import('./components/FeedbackForm'))
const StudentForm = React.lazy(() => import('./components/StudentDetails'))
const SubjectSelection = React.lazy(() => import('./components/SubjectSelection'))
const ThankYouPage = React.lazy(() => import('./components/Thankyou'))

// Add a loading component
const loading = (
  <div className="pt-3 text-center">
    <div className="sk-spinner sk-spinner-pulse"></div>
  </div>
)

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

  const ProtectedLayout = () => {
    const { isAuthenticated } = useAuth()
    return isAuthenticated ? <DefaultLayout /> : <Navigate to="/login" />
  }

  return (
    <BrowserRouter future={{ v7_startTransition: true }}>
      <StudentProvider>
        <Suspense fallback={loading}>
          <Routes>
            <Route path="/" element={<Navigate to="/select-login" />} />
            <Route path="/select-login" element={<LoginSelection />} />
            <Route path="/login" element={<Login />} />
            <Route path="/student-form" element={<StudentForm />} />
            <Route path="/subject-selection" element={<SubjectSelection />} />
            <Route path="/feedback" element={<FeedbackForm />} />
            <Route path="/thank-you" element={<ThankYouPage />} />
            <Route path="/*" element={<ProtectedLayout />} />
          </Routes>
          <ToastContainer position="top-right" autoClose={3000} />
        </Suspense>
      </StudentProvider>
    </BrowserRouter>
  )
}

export default App
