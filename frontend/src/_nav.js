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
  cilSchool,
  cilBell,
  cilWarning,
} from '@coreui/icons'
import { CNavGroup, CNavItem } from '@coreui/react'
import { components } from 'react-select'

const _nav = () => {
  const role = localStorage.getItem('userRole')

  const commonItems = [
    {
      component: CNavItem,
      name: 'Dashboard',
      to: '/dashboard',
      icon: <CIcon icon={cilSpeedometer} customClassName="nav-icon" />,
    },
    {
      component: CNavItem,
      name: 'Proctor Notes',
      to: '/proctor-notes',
      icon: <CIcon icon={cilEducation} customClassName="nav-icon" />,
    },
  ]

  const createNavGroup = (config) => ({
    ...config,
    component: CNavGroup,
    toggleIcon: ({ open }) => (
      <CIcon
        icon={config.icon.props.icon}
        customClassName={`nav-icon ${open ? 'nav-icon-active' : ''}`}
      />
    ),
  })

  const registerGroup = createNavGroup({
    name: 'Register',
    icon: <CIcon icon={cilGroup} customClassName="nav-icon" />,
    items: [
      {
        component: CNavItem,
        name: 'Create Faculty/Admin',
        to: '/create-faculty-admin',
      },
      {
        component: CNavItem,
        name: 'Student',
        to: '/student',
      },
      {
        component: CNavItem,
        name: 'Search',
        to: '/student-search',
      },
      {
        component: CNavItem,
        name: 'Student Number Update',
        to: '/studentNo-update',
      },
      {
        component: CNavItem,
        name: 'Student Name Update',
        to: '/studentName-update',
      },
    ],
  })

  const attendanceGroup = createNavGroup({
    name: 'Attendance',
    icon: <CIcon icon={cilTask} customClassName="nav-icon" />,
    items: [
      {
        component: CNavItem,
        name: 'Create',
        to: '/attendance',
      },
      {
        component: CNavItem,
        name: 'View',
        to: '/view-attendance',
      },
      {
        component: CNavItem,
        name: 'Report',
        to: '/attendance-report',
      },
    ],
  })

  const marksGroup = createNavGroup({
    name: 'Marks',
    icon: <CIcon icon={cilPencil} customClassName="nav-icon" />,
    items: [
      {
        component: CNavItem,
        name: 'Create',
        to: '/marks',
      },
      {
        component: CNavItem,
        name: 'Consolidated',
        to: '/consolidated-marks',
      },
      {
        component: CNavItem,
        name: 'Statement',
        to: '/marks-statement',
      },
      {
        component: CNavItem,
        name: 'Exam',
        to: '/exam',
      },
      {
        component: CNavItem,
        name: 'Exam MinMax',
        to: '/exam-minmax',
      },
    ],
  })

  const allocationGroup = createNavGroup({
    name: 'Allocations',
    icon: <CIcon icon={cilBriefcase} customClassName="nav-icon" />,
    items: [
      {
        component: CNavItem,
        name: 'Create',
        to: '/allocation',
      },
      {
        component: CNavItem,
        name: 'View',
        to: '/view-allocation',
      },
    ],
  })

  const feedbackGroup = createNavGroup({
    name: 'Feedback',
    icon: <CIcon icon={cilNotes} customClassName="nav-icon" />,
    items: [
      {
        component: CNavItem,
        name: 'Faculty Feedback',
        to: '/faculty-feedback',
      },
      {
        component: CNavItem,
        name: 'Suggestions Report',
        to: '/suggestions-report',
      },
      {
        component: CNavItem,
        name: 'Justified Report',
        to: '/justified-report',
      },
      {
        component: CNavItem,
        name: 'Feedback Delete',
        to: '/feedback-delete',
      },
      {
        component: CNavItem,
        name: 'Student Feedback List',
        to: '/student-feedback-list',
      },
      {
        component: CNavItem,
        name: 'Questions',
        to: '/question',
      },
    ],
  })

  const notificationGroup = createNavGroup({
    name: 'Notifications',
    icon: <CIcon icon={cilList} customClassName="nav-icon" />,
    items: [
      {
        component: CNavItem,
        name: 'Create',
        to: '/notification-form',
      },
      {
        component: CNavItem,
        name: 'View',
        to: '/notification-list',
      },
    ],
  })

  const masterGroup = createNavGroup({
    name: 'Master',
    icon: <CIcon icon={cilSchool} customClassName="nav-icon" />,
    items: [
      {
        component: CNavItem,
        name: 'Branch',
        to: '/branch',
      },
      {
        component: CNavItem,
        name: 'Batch',
        to: '/batch',
      },
      {
        component: CNavItem,
        name: 'Year',
        to: '/year',
      },
      {
        component: CNavItem,
        name: 'Division',
        to: '/division',
      },
      {
        component: CNavItem,
        name: 'Subject',
        to: '/subject',
      },
      {
        component: CNavItem,
        name: 'Institution',
        to: '/institution',
      },
    ],
  })

  const leaveManagementGroup = createNavGroup({
    name: 'Leave Management',
    icon: <CIcon icon={cilCalendar} customClassName="nav-icon" />,
    items: [
      {
        component: CNavItem,
        name: 'Create',
        to: '/leave',
      },
      {
        component: CNavItem,
        name: 'View',
        to: '/leave-list',
      },
    ],
  })

  const studentInfractionGroup = createNavGroup({
    name: 'Infractions',
    icon: <CIcon icon={cilWarning} customClassName="nav-icon" />,
    items: [
      {
        component: CNavItem,
        name: 'Create',
        to: '/infraction',
      },
      {
        component: CNavItem,
        name: 'View',
        to: '/infraction-list',
      },
    ],
  })

  const examTimeTableGroup = createNavGroup({
    name: 'Exam Time Table',
    icon: <CIcon icon={cilCalendar} customClassName="nav-icon" />,
    items: [
      {
        component: CNavItem,
        name: 'View/Create',
        to: '/exam-time-table',
      },
    ],
  })

  const hallTicketGroup = createNavGroup({
    name: 'Hall Ticket',
    icon: <CIcon icon={cilBuilding} customClassName="nav-icon" />,
    items: [
      {
        component: CNavItem,
        name: 'Create',
        to: '/hall-ticket',
      },
    ],
  })

  const studentNav = [
    ...commonItems,
    {
      ...attendanceGroup,
      items: [
        {
          component: CNavItem,
          name: 'Report',
          to: '/attendance-report',
        },
      ],
    },
    {
      component: CNavItem,
      name: 'View Allocations',
      to: '/view-allocation',
      icon: <CIcon icon={cilList} customClassName="nav-icon" />,
    },
    {
      ...marksGroup,
      items: [
        {
          component: CNavItem,
          name: 'Consolidated Marks',
          to: '/consolidated-marks',
        },
      ],
    },
    {
      component: CNavItem,
      name: 'Notifications',
      to: '/notification-list',
      icon: <CIcon icon={cilList} customClassName="nav-icon" />,
    },
    leaveManagementGroup,
    {
      component: CNavItem,
      name: 'Infractions',
      to: '/infraction-list',
      icon: <CIcon icon={cilWarning} customClassName="nav-icon" />,
    },
    examTimeTableGroup,
    hallTicketGroup,
  ]

  const facultyNav = [
    ...commonItems,
    {
      ...attendanceGroup,
      items: [
        {
          component: CNavItem,
          name: 'Create',
          to: '/attendance',
        },
        {
          component: CNavItem,
          name: 'View',
          to: '/view-attendance',
        },
        {
          component: CNavItem,
          name: 'Report',
          to: '/attendance-report',
        },
      ],
    },
    {
      component: CNavItem,
      name: 'View Allocations',
      to: '/view-allocation',
      icon: <CIcon icon={cilList} customClassName="nav-icon" />,
    },
    {
      ...marksGroup,
      items: [
        {
          component: CNavItem,
          name: 'Create',
          to: '/marks',
        },
      ],
    },
    {
      component: CNavItem,
      name: 'Notifications',
      to: '/notification-list',
      icon: <CIcon icon={cilList} customClassName="nav-icon" />,
    },
    leaveManagementGroup,
    studentInfractionGroup,
    examTimeTableGroup,
    hallTicketGroup,
  ]

  const adminNav = [
    ...commonItems,
    registerGroup,
    attendanceGroup,
    marksGroup,
    allocationGroup,
    feedbackGroup,
    notificationGroup,
    leaveManagementGroup,
    studentInfractionGroup,
    examTimeTableGroup,
    hallTicketGroup,
    masterGroup,
  ]

  switch (role) {
    case 'student':
      return studentNav
    case 'faculty':
      return facultyNav
    case 'admin':
      return adminNav
    default:
      return commonItems
  }
}

export default _nav
