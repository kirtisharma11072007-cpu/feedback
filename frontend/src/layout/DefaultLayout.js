import React from 'react'
import { AppContent, AppSidebar, AppFooter, AppHeader } from '../components/index'
import { useLocation } from 'react-router-dom'

const DefaultLayout = () => {
  const location = useLocation()
  // Check if we're on the feedback page
  const isFeedbackPage = location.pathname === '/feedback'

  return (
    <div>
      {!isFeedbackPage && <AppSidebar />}
      <div className="wrapper d-flex flex-column min-vh-100 bg-light">
        {!isFeedbackPage && <AppHeader />}
        <div className="body flex-grow-1 px-3">
          <AppContent />
        </div>
        {!isFeedbackPage && <AppFooter />}
      </div>
    </div>
  )
}

export default DefaultLayout
