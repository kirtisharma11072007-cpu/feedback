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
      name: 'Staff Diary',
      to: '/staff-diary',
      icon: <CIcon icon={cilLibrary} customClassName="nav-icon" />,
    },
    role === 'student' && {
      component: CNavItem,
      name: 'Submit Feedback',
      to: '/feedback',
      icon: <CIcon icon={cilNotes} customClassName="nav-icon" />,
    },
  ].filter(Boolean)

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
      {
        component: CNavItem,
        name: 'Phone Number Update',
        to: '/phoneNumber-update',
      },
      {
        component: CNavItem,
        name: 'Subject Update',
        to: '/subject-update',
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
        name: 'All Faculty Feedback',
        to: '/all-faculty-feedback',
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
        name: 'Designation',
        to: '/designation',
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

  const SupplementaryGroup = createNavGroup({
    name: 'Supplementary',
    icon: <CIcon icon={cilBuilding} customClassName="nav-icon" />,
    items: [
      {
        component: CNavItem,
        name: 'Create',
        to: '/supplementary',
      },
    ],
  })

  const studentNav = [
    ...commonItems,
    {
      component: CNavItem,
      name: 'View Allocations',
      to: '/view-allocation',
      icon: <CIcon icon={cilList} customClassName="nav-icon" />,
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
  ]

  const facultyNav = [
    ...commonItems,
    {
      component: CNavItem,
      name: 'View Allocations',
      to: '/view-allocation',
      icon: <CIcon icon={cilList} customClassName="nav-icon" />,
    },
    {
      component: CNavItem,
      name: 'Create Marks',
      to: '/marks',
      icon: <CIcon icon={cilPencil} customClassName="nav-icon" />,
    },
    attendanceGroup, // Add attendance group for faculty
    {
      component: CNavItem,
      name: 'Notifications',
      to: '/notification-list',
      icon: <CIcon icon={cilList} customClassName="nav-icon" />,
    },
    leaveManagementGroup,
    studentInfractionGroup,
    examTimeTableGroup,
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
    SupplementaryGroup,
    masterGroup,
    {
      component: CNavItem,
      name: 'Events Calendar',
      to: '/event-calendar',
      icon: <CIcon icon={cilCalendar} customClassName="nav-icon" />,
    },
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
