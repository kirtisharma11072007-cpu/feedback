import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from './StudentContext'
import PropTypes from 'prop-types'

const PrivateRoute = ({ children }) => {
  const { authState } = useAuth()

  if (!authState.token) {
    return <Navigate to="/login" />
  }

  return children
}

PrivateRoute.propTypes = {
  children: PropTypes.node.isRequired,
}

export default PrivateRoute
