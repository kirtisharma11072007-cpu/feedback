import React from 'react'

const Dashboard = React.lazy(() => import('./views/dashboard/Dashboard'))
const Colors = React.lazy(() => import('./views/theme/colors/Colors'))
const CreateAllocation = React.lazy(() => import('./components/Allocation'))
const ViewAllocation = React.lazy(() => import('./components/AllocationTable'))
const FacultyFeedback = React.lazy(() => import('./components/FacultyFeedbackView'))
const JustifiedReport = React.lazy(() => import('./components/JustifiedReport'))
const SuggestionsReport = React.lazy(() => import('./components/SuggestionsReport'))
const FeedbackDelete = React.lazy(() => import('./components/FeedbackDelete'))
const StudentFeedbackList = React.lazy(() => import('./components/StudentFeedbackList'))
const Branch = React.lazy(() => import('./components/CreateBranch'))
const Batch = React.lazy(() => import('./components/CreateBatch'))
const Year = React.lazy(() => import('./components/CreateYear'))
const Division = React.lazy(() => import('./components/CreateDivision'))
const Subject = React.lazy(() => import('./components/CreateSubject'))
const Question = React.lazy(() => import('./components/CreateQuestion'))
const Student = React.lazy(() => import('./components/CreateStudent'))
const StudentSearch = React.lazy(() => import('./components/StudentSearch'))
const Attendance = React.lazy(() => import('./components/CreateAttendence'))
const ViewAttendece = React.lazy(() => import('./components/ViewAttendence'))
const AttendanceReport = React.lazy(() => import('./components/AttendenceReport'))
const Exam = React.lazy(() => import('./components/CreateExam'))
const Marks = React.lazy(() => import('./components/CreateMarks'))
const ConsalidatedMarksReport = React.lazy(() => import('./components/ConsolidatedMarksReport'))
const Institution = React.lazy(() => import('./components/EditInstituion'))
const MarksStatement = React.lazy(() => import('./components/MarksStatement'))
const StudentNumberUpdate = React.lazy(() => import('./components/StudentNumberUpdate'))
const StudentNameUpdate = React.lazy(() => import('./components/StudentNameUpdate'))
const CreateFacultyAdmin = React.lazy(() => import('./components/CreateFacultyAdmin'))
const ExamMinMax = React.lazy(() => import('./components/ExamMinMax'))
const staffDiary = React.lazy(() => import('./components/StaffDiary'))
const NotificationForm = React.lazy(() => import('./components/NotificationForm'))
const NotificationList = React.lazy(() => import('./components/NotificationList'))
const LeaveManagement = React.lazy(() => import('./components/LeaveManagement'))
const LeaveManagementList = React.lazy(() => import('./components/LeaveManagementList'))
const StudentInfractions = React.lazy(() => import('./components/StudentInfractions'))
const StudentInfractionsList = React.lazy(() => import('./components/StudentInfractionsList'))
const ExamTimeTable = React.lazy(() => import('./components/ExamTimeTable'))
const HallTicket = React.lazy(() => import('./components/HallTicket'))
const SupplemenaryExam = React.lazy(() => import('./components/Supplementary'))
const AllFacultyFeedback = React.lazy(() => import('./components/AllFacultyFeedback'))
const PhoneNumberUpdate = React.lazy(() => import('./components/PhoneNumberUpdate'))
const StudentSubjectUpdate = React.lazy(() => import('./components/StudenSubjectUpdate'))
const EventCalender = React.lazy(() => import('./components/EventCalender'))
const Designation = React.lazy(() => import('./components/CreateDesignation'))
// Feedback
const FeedbackFormWrapper = React.lazy(() => import('./components/FeedbackFormWrapper'))
const ThankYou = React.lazy(() => import('./components/ThankYou'))

// Base
const Accordion = React.lazy(() => import('./views/base/accordion/Accordion'))
const Breadcrumbs = React.lazy(() => import('./views/base/breadcrumbs/Breadcrumbs'))
const Cards = React.lazy(() => import('./views/base/cards/Cards'))
const Carousels = React.lazy(() => import('./views/base/carousels/Carousels'))
const Collapses = React.lazy(() => import('./views/base/collapses/Collapses'))
const ListGroups = React.lazy(() => import('./views/base/list-groups/ListGroups'))
const Navs = React.lazy(() => import('./views/base/navs/Navs'))
const Paginations = React.lazy(() => import('./views/base/paginations/Paginations'))
const Placeholders = React.lazy(() => import('./views/base/placeholders/Placeholders'))
const Popovers = React.lazy(() => import('./views/base/popovers/Popovers'))
const Progress = React.lazy(() => import('./views/base/progress/Progress'))
const Spinners = React.lazy(() => import('./views/base/spinners/Spinners'))
const Tabs = React.lazy(() => import('./views/base/tabs/Tabs'))
const Tables = React.lazy(() => import('./views/base/tables/Tables'))
const Tooltips = React.lazy(() => import('./views/base/tooltips/Tooltips'))

// Buttons
const Buttons = React.lazy(() => import('./views/buttons/buttons/Buttons'))
const ButtonGroups = React.lazy(() => import('./views/buttons/button-groups/ButtonGroups'))
const Dropdowns = React.lazy(() => import('./views/buttons/dropdowns/Dropdowns'))

//Forms
const ChecksRadios = React.lazy(() => import('./views/forms/checks-radios/ChecksRadios'))
const FloatingLabels = React.lazy(() => import('./views/forms/floating-labels/FloatingLabels'))
const FormControl = React.lazy(() => import('./views/forms/form-control/FormControl'))
const InputGroup = React.lazy(() => import('./views/forms/input-group/InputGroup'))
const Layout = React.lazy(() => import('./views/forms/layout/Layout'))
const Range = React.lazy(() => import('./views/forms/range/Range'))
const Select = React.lazy(() => import('./views/forms/select/Select'))
const Validation = React.lazy(() => import('./views/forms/validation/Validation'))

const Charts = React.lazy(() => import('./views/charts/Charts'))

// Icons
const CoreUIIcons = React.lazy(() => import('./views/icons/coreui-icons/CoreUIIcons'))
const Flags = React.lazy(() => import('./views/icons/flags/Flags'))
const Brands = React.lazy(() => import('./views/icons/brands/Brands'))

// Notifications
const Alerts = React.lazy(() => import('./views/notifications/alerts/Alerts'))
const Badges = React.lazy(() => import('./views/notifications/badges/Badges'))
const Modals = React.lazy(() => import('./views/notifications/modals/Modals'))
const Toasts = React.lazy(() => import('./views/notifications/toasts/Toasts'))

const Widgets = React.lazy(() => import('./views/widgets/Widgets'))

const routes = [
  { path: '/', exact: true, name: 'Home' },
  { path: '/dashboard', name: 'Dashboard', element: Dashboard },
  {
    path: '/feedback',
    name: 'Feedback',
    element: FeedbackFormWrapper,
    exact: true,
  },
  { path: '/thank-you', name: 'Thank You', element: ThankYou },
  { path: '/theme', name: 'Theme', element: Colors, exact: true },
  { path: '/theme/colors', name: 'Colors', element: Colors },
  { path: '/allocation', name: 'Allocation', element: CreateAllocation },
  { path: '/allocation/edit/:id', name: 'Edit Allocation', element: CreateAllocation },
  { path: '/view-allocation', name: 'View Allocation', element: ViewAllocation },
  { path: '/faculty-feedback', name: 'Faculty Feedback', element: FacultyFeedback },
  { path: '/justified-report', name: 'Justified Report', element: JustifiedReport },
  { path: '/suggestions-report', name: 'Suggestions Report', element: SuggestionsReport },
  { path: '/feedback-delete', name: 'Feedback Delete', element: FeedbackDelete },
  { path: '/student-feedback-list', name: 'Student Feedback List', element: StudentFeedbackList },
  { path: '/branch', name: ' Branch', element: Branch },
  { path: '/batch', name: ' Batch', element: Batch },
  { path: '/year', name: ' Year', element: Year },
  { path: '/division', name: ' Division', element: Division },
  { path: '/subject', name: ' Subject', element: Subject },
  { path: '/question', name: ' Question', element: Question },
  { path: '/student', name: 'Student', element: Student },
  { path: '/student-search', name: 'Student Search', element: StudentSearch },
  { path: '/attendance', name: 'Attendance', element: Attendance },
  { path: '/view-attendance', name: 'View Attendance', element: ViewAttendece },
  { path: '/attendance-report', name: 'Attendance Report', element: AttendanceReport },
  { path: '/exam', name: 'Exam', element: Exam },
  { path: '/marks', name: 'Marks', element: Marks },
  {
    path: '/consolidated-marks',
    name: 'Consolidated Marks',
    element: ConsalidatedMarksReport,
  },
  { path: '/institution', name: 'Institution', element: Institution },
  { path: '/marks-statement', name: 'Marks Statement', element: MarksStatement },
  { path: '/studentNo-update', name: 'Student Number Update', element: StudentNumberUpdate },
  { path: '/studentName-update', name: 'Student Name Update', element: StudentNameUpdate },
  { path: '/create-faculty-admin', name: 'Create Faculty/Admin', element: CreateFacultyAdmin },
  { path: '/exam-minmax', name: 'Exam Min Max', element: ExamMinMax },
  { path: '/staff-diary', name: 'Staff Diary', element: staffDiary },
  { path: '/notification-form', name: 'Notification Form', element: NotificationForm },
  { path: '/notification-list', name: 'Notification List', element: NotificationList },
  { path: '/leave', name: 'Leave Management', element: LeaveManagement },
  { path: '/leave-list', name: 'Leave Management List', element: LeaveManagementList },
  { path: '/infraction', name: 'Student Infractions', element: StudentInfractions },
  { path: '/infraction-list', name: 'Student Infractions List', element: StudentInfractionsList },
  { path: '/exam-time-table', name: 'Exam Time Table', element: ExamTimeTable },
  { path: '/hall-ticket', name: 'Hall Ticket', element: HallTicket },
  { path: '/supplementary', name: 'Supplementary Exam', element: SupplemenaryExam },
  {
    path: '/all-faculty-feedback',
    name: 'All Faculty Feedback',
    element: AllFacultyFeedback,
  },
  {
    path: '/phoneNumber-update',
    name: 'Phone Number Update',
    element: PhoneNumberUpdate,
  },
  {
    path: '/subject-update',
    name: 'Student Subject Update',
    element: StudentSubjectUpdate,
  },
  {
    path: '/event-calendar',
    name: 'Event Calendar',
    element: EventCalender,
  },
  { path: '/base/accordion', name: 'Accordion', element: Accordion },
  { path: '/base/breadcrumbs', name: 'Breadcrumbs', element: Breadcrumbs },
  { path: '/base/cards', name: 'Cards', element: Cards },
  { path: '/base/carousels', name: 'Carousel', element: Carousels },
  { path: '/base/collapses', name: 'Collapse', element: Collapses },
  { path: '/base/list-groups', name: 'List Groups', element: ListGroups },
  { path: '/base/navs', name: 'Navs', element: Navs },
  { path: '/base/paginations', name: 'Paginations', element: Paginations },
  { path: '/base/placeholders', name: 'Placeholders', element: Placeholders },
  { path: '/base/popovers', name: 'Popovers', element: Popovers },
  { path: '/base/progress', name: 'Progress', element: Progress },
  { path: '/base/spinners', name: 'Spinners', element: Spinners },
  { path: '/base/tabs', name: 'Tabs', element: Tabs },
  { path: '/base/tables', name: 'Tables', element: Tables },
  { path: '/base/tooltips', name: 'Tooltips', element: Tooltips },
  { path: '/buttons', name: 'Buttons', element: Buttons, exact: true },
  { path: '/buttons/buttons', name: 'Buttons', element: Buttons },
  { path: '/buttons/dropdowns', name: 'Dropdowns', element: Dropdowns },
  { path: '/buttons/button-groups', name: 'Button Groups', element: ButtonGroups },
  { path: '/charts', name: 'Charts', element: Charts },
  { path: '/forms', name: 'Forms', element: FormControl, exact: true },
  { path: '/forms/form-control', name: 'Form Control', element: FormControl },
  { path: '/forms/select', name: 'Select', element: Select },
  { path: '/forms/checks-radios', name: 'Checks & Radios', element: ChecksRadios },
  { path: '/forms/range', name: 'Range', element: Range },
  { path: '/forms/input-group', name: 'Input Group', element: InputGroup },
  { path: '/forms/floating-labels', name: 'Floating Labels', element: FloatingLabels },
  { path: '/forms/layout', name: 'Layout', element: Layout },
  { path: '/forms/validation', name: 'Validation', element: Validation },
  { path: '/icons', exact: true, name: 'Icons', element: CoreUIIcons },
  { path: '/icons/coreui-icons', name: 'CoreUI Icons', element: CoreUIIcons },
  { path: '/icons/flags', name: 'Flags', element: Flags },
  { path: '/icons/brands', name: 'Brands', element: Brands },
  { path: '/notifications', name: 'Notifications', element: Alerts, exact: true },
  { path: '/notifications/alerts', name: 'Alerts', element: Alerts },
  { path: '/notifications/badges', name: 'Badges', element: Badges },
  { path: '/notifications/modals', name: 'Modals', element: Modals },
  { path: '/notifications/toasts', name: 'Toasts', element: Toasts },
  { path: '/widgets', name: 'Widgets', element: Widgets },
  { path: '/designation', name: 'Designation', element: Designation },
]

export default routes
