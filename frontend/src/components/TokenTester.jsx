import React, { useState } from 'react'
import axios from '../utils'
import { CButton, CCard, CCardBody, CListGroup, CListGroupItem, CButtonGroup } from '@coreui/react'

const TokenTester = () => {
  const [logs, setLogs] = useState([])

  const addLog = (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString()
    setLogs((prev) => [...prev, { timestamp, message, type }])
  }

  const testTokenFlow = async () => {
    try {
      setLogs([])

      // 1. Initial request
      addLog('Making initial request...')
      const initialResponse = await axios.get('/api/auth/me')
      addLog('Initial request successful')
      addLog(`Current CSRF token present: ${!!document.cookie.includes('XSRF-TOKEN')}`)

      // 2. Wait for token expiration (15s + 1s buffer)
      addLog('Waiting for token expiration...')
      await new Promise((r) => setTimeout(r, 16000))

      // 3. Make request with expired token
      addLog('Making request with expired token...')
      await axios.get('/api/auth/me')
      addLog('Request succeeded with auto-refresh!')
      addLog('CSRF token and refresh token cookies refreshed')
    } catch (error) {
      addLog(`Error: ${error.response?.data?.message || error.message}`, 'error')
      if (
        error.response?.data?.code === 'SESSION_EXPIRED' ||
        error.response?.data?.code === 'CSRF_MISSING'
      ) {
        addLog('Session expired or CSRF validation failed, redirecting to login...', 'error')
      }
    }
  }

  const testSessionExpiration = async () => {
    try {
      setLogs([])
      addLog('Testing session expiration...')

      // Test with missing CSRF token
      document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;'
      addLog('Removed CSRF token cookie')

      // Try making a request
      addLog('Making request without CSRF token...')
      await axios.get('/api/auth/me')
    } catch (error) {
      addLog(`Error: ${error.response?.data?.message}`, 'error')
      if (error.response?.data?.code === 'CSRF_MISSING') {
        addLog('CSRF validation failed as expected', 'error')
      }
    }
  }

  return (
    <CCard className="m-4">
      <CCardBody>
        <h2 className="mb-4">Token Refresh Tester</h2>

        <CButtonGroup className="mb-4">
          <CButton color="primary" onClick={testTokenFlow}>
            Test Token Refresh Flow
          </CButton>
          <CButton color="danger" onClick={testSessionExpiration}>
            Test Session Expiration
          </CButton>
        </CButtonGroup>

        <CListGroup>
          {logs.map((log, index) => (
            <CListGroupItem key={index} color={log.type === 'error' ? 'danger' : undefined}>
              <small className="text-muted">{log.timestamp}</small>
              <span className="ms-3">{log.message}</span>
            </CListGroupItem>
          ))}
        </CListGroup>
      </CCardBody>
    </CCard>
  )
}

export default TokenTester
