import React, { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import axios from '../utils'
import {
  CCloseButton,
  CSidebar,
  CSidebarBrand,
  CSidebarFooter,
  CSidebarHeader,
  CSidebarToggler,
  CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'

import { AppSidebarNav } from './AppSidebarNav'

import { sygnet } from 'src/assets/brand/sygnet'

import _nav from '../_nav'

const AppSidebar = () => {
  const [institution, setInstitution] = useState(null)
  const dispatch = useDispatch()
  const unfoldable = useSelector((state) => state.sidebarUnfoldable)
  const sidebarShow = useSelector((state) => state.sidebarShow)
  const navigate = useNavigate()
  const role = localStorage.getItem('userRole')
  const navigation = _nav(role) // Pass role to _nav function

  useEffect(() => {
    const fetchInstitution = async () => {
      try {
        const response = await axios.get('/api/institution')
        setInstitution(response.data)
      } catch (error) {
        console.error('Error fetching institution:', error)
      }
    }
    fetchInstitution()
  }, [])

  return (
    <CSidebar
      className="border-end"
      colorScheme="dark"
      position="fixed"
      unfoldable={unfoldable}
      visible={sidebarShow}
      onVisibleChange={(visible) => {
        dispatch({ type: 'set', sidebarShow: visible })
      }}
    >
      <CSidebarHeader className="border-bottom">
        <CSidebarBrand className="d-flex align-items-center justify-content-center" to="/">
          {institution ? (
            <div className="sidebar-brand-full text-center" style={{ minWidth: '180px' }}>
              <h3
                className="m-0 text-white fw-bold"
                style={{ fontSize: '1.5rem', letterSpacing: '0.5px' }}
              >
                {institution.college_abbr}
              </h3>
              {institution.college_name && (
                <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>
                  {institution.college_name}
                </small>
              )}
            </div>
          ) : (
            <div
              className="d-flex align-items-center justify-content-center"
              style={{ minHeight: '60px' }}
            >
              <CSpinner color="light" size="sm" />
            </div>
          )}
          <CIcon customClassName="sidebar-brand-narrow d-none" icon={sygnet} height={32} />
        </CSidebarBrand>
        <CCloseButton
          className="d-lg-none"
          dark
          onClick={() => dispatch({ type: 'set', sidebarShow: false })}
        />
      </CSidebarHeader>
      <AppSidebarNav items={navigation} />
      <CSidebarFooter className="border-top">
        <div className="d-flex justify-content-between align-items-center p-3">
          <CSidebarToggler
            onClick={() => dispatch({ type: 'set', sidebarUnfoldable: !unfoldable })}
          />
        </div>
      </CSidebarFooter>
    </CSidebar>
  )
}

export default React.memo(AppSidebar)
