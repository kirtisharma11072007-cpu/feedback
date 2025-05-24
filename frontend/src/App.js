import React, { Suspense, useEffect } from 'react'
import { BrowserRouter, Route, Routes, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { useAuth } from './components/StudentContext'
import { useColorModes } from '@coreui/react'
import './scss/style.scss'
import './scss/examples.scss'
import { StudentProvider } from './components/StudentContext'
import LoginSelection from './components/LoginSelection'
import { ToastContainer } from 'react-toastify'

// Lazy-loaded components
const DefaultLayout = React.lazy(() => import('./layout/DefaultLayout'))
const Login = React.lazy(() => import('./components/Login'))
const FeedbackFormWrapper = React.lazy(() => import('./components/FeedbackFormWrapper'))
const StudentForm = React.lazy(() => import('./components/StudentDetails'))
const SubjectSelection = React.lazy(() => import('./components/SubjectSelection'))
const ThankYouPage = React.lazy(() => import('./components/ThankYou'))
const ForgotPassword = React.lazy(() => import('./components/Forgotpssword'))

// Direct imports for small components
import TokenTester from './components/TokenTester'
import SessionMonitor from './components/SessionMonitor'

const loading = (
  <div className="pt-3 text-center">
    <div className="sk-spinner sk-spinner-pulse"></div>
  </div>
)

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/login', { state: { from: location } })
    }
  }, [location, navigate])

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return children
}

const PublicRoute = ({ children }) => {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  return isAuthenticated ? (
    <Navigate to={location.state?.from?.pathname || '/dashboard'} replace />
  ) : (
    children
  )
}

const App = () => {
  const { setColorMode } = useColorModes('coreui-free-react-admin-template-theme')
  const storedTheme = useSelector((state) => state.theme)

  useEffect(() => {
    const theme = localStorage.getItem('theme') || storedTheme || 'light'
    setColorMode(theme)

    const handleThemeChange = (e) => {
      if (e.key === 'theme') {
        setColorMode(e.newValue || 'light')
      }
    }

    window.addEventListener('storage', handleThemeChange)
    return () => window.removeEventListener('storage', handleThemeChange)
  }, [setColorMode, storedTheme])

  return (
    <BrowserRouter>
      <StudentProvider>
        <SessionMonitor />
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
            <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />
            <Route path="/student-form" element={<StudentForm />} />
            <Route path="/subject-selection" element={<SubjectSelection />} />
            <Route path="/thank-you" element={<ThankYouPage />} />
            <Route path="/feedback" element={<FeedbackFormWrapper />} />
            <Route
              path="/*"
              element={
                <ProtectedRoute>
                  <DefaultLayout />
                </ProtectedRoute>
              }
            />
            <Route
              path="/test-tokens"
              element={
                <ProtectedRoute>
                  <TokenTester />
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
