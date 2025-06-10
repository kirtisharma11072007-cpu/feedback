import React from 'react'
import { CFooter } from '@coreui/react'

const AppFooter = () => {
  return (
    <CFooter className="px-4">
      <div className="ms-auto">
        <span className="me-1">Powered by</span>
        <a href="https://kanbro.in/" target="_blank" rel="noopener noreferrer">
          Kanbro Coporation
        </a>
      </div>
    </CFooter>
  )
}

export default React.memo(AppFooter)
