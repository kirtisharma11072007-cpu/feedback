import React from 'react'
import CIcon from '@coreui/icons-react'
import {
  cilSpeedometer,
  cilEducation,
  cilList,
  cilPeople,
  cilNotes,
  cilBriefcase,
  cilLibrary,
  cilPencil,
  cilGroup,
  cilUser,
  cilCalendar,
  cilBuilding,
  cilRoom,
  cilSearch,
  cilTrash,
  cilChart,
  cilLightbulb,
  cilTask,
  cilCheckAlt,
  cilBarChart,
  cilBook,
} from '@coreui/icons'
import { CNavItem } from '@coreui/react'

const getNavItems = (role) => {
  const commonItems = [
    {
      component: CNavItem,
      name: 'Dashboard',
      to: '/dashboard',
      icon: <CIcon icon={cilSpeedometer} customClassName="nav-icon" />,
    },
  ]

  // Role-specific items
  const roleItems = {
    student: [
      {
        component: CNavItem,
        name: 'My Marks',
        to: '/student-marks',
        icon: <CIcon icon={cilNotes} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: 'My Attendance',
        to: '/student-attendance',
        icon: <CIcon icon={cilCalendar} customClassName="nav-icon" />,
      },
    ],
    faculty: [
      {
        component: CNavItem,
        name: 'Attendance',
        to: '/attendance',
        icon: <CIcon icon={cilTask} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: 'View Attendance',
        to: '/view-attendance',
        icon: <CIcon icon={cilCheckAlt} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: ' Marks',
        to: '/marks',
        icon: <CIcon icon={cilUser} customClassName="nav-icon" />,
      },
    ],
    admin: [
      {
        component: CNavItem,
        name: 'Allocation',
        to: '/allocation',
        icon: <CIcon icon={cilBriefcase} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: 'View Allocations',
        to: '/view-allocation',
        icon: <CIcon icon={cilList} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: 'Faculty Feedback',
        to: '/faculty-feedback',
        icon: <CIcon icon={cilNotes} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: 'Justified Report',
        to: '/justified-report',
        icon: <CIcon icon={cilChart} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: 'Suggestions Report',
        to: '/suggestions-report',
        icon: <CIcon icon={cilLightbulb} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: 'Feedback Delete',
        to: '/feedback-delete',
        icon: <CIcon icon={cilTrash} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: 'Student Feedback List',
        to: '/student-feedback-list',
        icon: <CIcon icon={cilList} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: ' Branch',
        to: '/branch',
        icon: <CIcon icon={cilBuilding} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: 'Batch',
        to: '/batch',
        icon: <CIcon icon={cilGroup} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: ' Year',
        to: '/year',
        icon: <CIcon icon={cilCalendar} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: ' Division',
        to: '/division',
        icon: <CIcon icon={cilRoom} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: ' Teacher',
        to: '/teacher',
        icon: <CIcon icon={cilPeople} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: ' Subject',
        to: '/subject',
        icon: <CIcon icon={cilLibrary} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: ' Question',
        to: '/question',
        icon: <CIcon icon={cilPencil} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: ' Student',
        to: '/student',
        icon: <CIcon icon={cilEducation} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: ' Search',
        to: '/student-search',
        icon: <CIcon icon={cilSearch} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: ' Attendance Report',
        to: '/attendance-report',
        icon: <CIcon icon={cilBarChart} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: ' Exam',
        to: '/exam',
        icon: <CIcon icon={cilBook} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: 'Consolidated Marks',
        to: '/consolidated-marks',
        icon: <CIcon icon={cilBarChart} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: ' Institution',
        to: '/institution',
        icon: <CIcon icon={cilBuilding} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: 'Marks Statement',
        to: '/marks-statement',
        icon: <CIcon icon={cilList} customClassName="nav-icon" />,
      },
    ],
  }

  return [...commonItems, ...(roleItems[role] || [])]
}

const _nav = () => {
  const role = localStorage.getItem('userRole')
  return getNavItems(role)
}

export default _nav
