import React, { useState, useEffect } from 'react'
import Select, { components } from 'react-select'
import axios from 'axios'
import {
  CCard,
  CCardBody,
  CCardHeader,
  CForm,
  CFormInput,
  CFormSelect,
  CButton,
  CListGroup,
  CListGroupItem,
  CSpinner,
  CAlert,
  CModal,
  CModalHeader,
  CModalBody,
  CModalFooter,
  CTable,
  CTableHead,
  CTableRow,
  CTableHeaderCell,
  CTableBody,
  CTableDataCell,
  CBadge,
} from '@coreui/react'
import { toast } from 'react-toastify'

// Add these custom components for Select
const Option = (props) => {
  return (
    <div>
      <components.Option {...props}>
        <input
          type="checkbox"
          checked={props.isSelected}
          onChange={() => null}
          className="me-2"
        />
        <label>{props.label}</label>
      </components.Option>
    </div>
  )
}

const MultiValue = (props) => {
  return (
    <components.MultiValue {...props}>
      <span>{props.data.label}</span>
    </components.MultiValue>
  )
}

const CreateSubject = () => {
  const [branches, setBranches] = useState([])
  const [subjects, setSubjects] = useState([])
  const [newSubject, setNewSubject] = useState({
    name: '',
    type: 'main',
    compulsion: true,
    part: '',
    subjects_abbr: '',
    subject_code: '',
    category: 'theory',
    branch: [],
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editModal, setEditModal] = useState({ show: false, subject: null })
  const [deleteModal, setDeleteModal] = useState({ show: false, subject: null })
  const [editSubjectData, setEditSubjectData] = useState({
    name: '',
    type: 'main',
    subjects_abbr: '',
    subject_code: '',
    category: 'theory',
    part: '',
    compulsion: true,
    branch: [],
  })
  const [expandedBranches, setExpandedBranches] = useState(null)

  const formatSubjectType = (type) => {
    const validType = type || 'main'
    return validType.charAt(0).toUpperCase() + validType.slice(1)
  }

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token')
    if (!token) {
      throw new Error('No authentication token found')
    }
    return {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    }
  }

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [subjectsRes, branchesRes] = await Promise.all([
          axios.get('/api/subjects', getAuthHeaders()),
          axios.get('/api/branches', getAuthHeaders()),
        ])
        const sortedSubjects = subjectsRes.data.sort((a, b) => a.name.localeCompare(b.name))
        setSubjects(sortedSubjects)
        setBranches(branchesRes.data)
      } catch (error) {
        const errorMsg = error.response?.data?.message || 'Error fetching data'
        setError(errorMsg)
        toast.error(errorMsg)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  const handleCreateSubject = async (e) => {
    e.preventDefault()
    if (!newSubject.name.trim()) {
      toast.error('Subject name cannot be empty')
      return
    }

    if (!newSubject.subjects_abbr.trim()) {
      toast.error('Subject abbreviation cannot be empty')
      return
    }

    if (newSubject.branch.length === 0) {
      toast.error('Please select at least one branch')
      return
    }

    setIsSubmitting(true)
    try {
      const headers = getAuthHeaders()
      const existingSubject = subjects.find(
        (s) => s.name.toLowerCase() === newSubject.name.toLowerCase(),
      )
      if (existingSubject) {
        toast.error('Subject with this name already exists')
        return
      }

      const response = await axios.post(
        '/api/subjects',
        {
          ...newSubject,
          name: newSubject.name.trim(),
          subjects_abbr: newSubject.subjects_abbr.trim(),
          adminId: localStorage.getItem('adminId'),
        },
        headers,
      )

      const updatedSubjects = [...subjects, response.data].sort((a, b) =>
        a.name.localeCompare(b.name),
      )
      setSubjects(updatedSubjects)
      setNewSubject({
        name: '',
        type: 'main',
        compulsion: true,
        part: '',
        subjects_abbr: '',
        subject_code: '',
        category: 'theory',
        branch: [],
      })
      toast.success('Subject created successfully')
    } catch (error) {
      const errorMsg =
        error.response?.data?.message ||
        (error.message === 'No authentication token found'
          ? 'Please login again'
          : 'Error creating subject')
      toast.error(errorMsg)
      if (error.response?.status === 401) {
        console.log('Unauthorized - redirect to login')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEdit = async () => {
    try {
      const response = await axios.put(
        `/api/subjects/${editModal.subject._id}`,
        {
          ...editSubjectData,
          name: editSubjectData.name.trim(),
          branch: editSubjectData.branch,
        },
        getAuthHeaders(),
      )
      const updatedSubjects = subjects
        .map((s) => (s._id === editModal.subject._id ? response.data : s))
        .sort((a, b) => a.name.localeCompare(b.name))
      setSubjects(updatedSubjects)
      setEditModal({ show: false, subject: null })
      toast.success('Subject updated successfully')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error updating subject')
    }
  }

  const handleDelete = async () => {
    try {
      await axios.delete(`/api/subjects/${deleteModal.subject._id}`, getAuthHeaders())
      setSubjects(subjects.filter((s) => s._id !== deleteModal.subject._id))
      setDeleteModal({ show: false, subject: null })
      toast.success('Subject deleted successfully')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error deleting subject')
    }
  }

  const getBranchOptions = () => {
    return branches.map((branch) => ({
      value: branch._id,
      label: branch.name,
    }))
  }

  const getSelectedBranchValues = () => {
    return newSubject.branch
      .map((branchId) => {
        const branch = branches.find((b) => b._id === branchId)
        return {
          value: branch?._id,
          label: branch?.name,
        }
      })
      .filter(Boolean)
  }

  const customStyles = {
    option: (provided, state) => ({
      ...provided,
      backgroundColor: state.isSelected ? '#d1e7ff' : 'white',
      color: '#333',
      '&:hover': {
        backgroundColor: '#f0f7ff',
      },
      padding: '8px 12px',
    }),
    multiValue: (provided) => ({
      ...provided,
      backgroundColor: '#e9ecef',
      margin: '2px',
    }),
    control: (provided) => ({
      ...provided,
      minHeight: '38px',
      width: '100%',
    }),
    valueContainer: (provided) => ({
      ...provided,
      padding: '2px 8px',
    }),
    menu: (provided) => ({
      ...provided,
      zIndex: 9999,
    }),
  }

  const branchCellStyles = {
    maxWidth: '200px',
    overflow: 'visible', // Changed from 'hidden' to allow popover to show
    position: 'relative'
  }

  const branchListPopoverStyles = {
    position: 'absolute',
    backgroundColor: 'white',
    border: '1px solid #ddd',
    borderRadius: '4px',
    padding: '8px',
    boxShadow: '0 4px 8px rgba(0,0,0,0.2)',
    zIndex: 9999, // Increased z-index to appear above table
    maxWidth: '300px',
    maxHeight: '200px',
    overflowY: 'auto',
    left: '0',
    top: '100%',
    marginTop: '4px',
    minWidth: '150px',
    backgroundColor: '#fff',
    listStyle: 'none',
    cursor: 'default'
  }

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (expandedBranches && !event.target.closest('td')) {
        setExpandedBranches(null)
      }
    }

    document.addEventListener('click', handleClickOutside)
    return () => {
      document.removeEventListener('click', handleClickOutside)
    }
  }, [expandedBranches])

  return (
    <div className="p-4">
      <CCard>
        <CCardHeader>
          <strong>Create Subject</strong>
        </CCardHeader>
        <CCardBody>
          <CForm onSubmit={handleCreateSubject}>
            <div className="row g-3">
              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <CFormInput
                    type="text"
                    placeholder="Enter subject name"
                    value={newSubject.name}
                    onChange={(e) => setNewSubject({ ...newSubject, name: e.target.value })}
                    required
                    label="Subject Name"
                  />
                </div>
                <div className="col-md-3">
                  <CFormInput
                    type="text"
                    placeholder="Enter subject abbreviation"
                    value={newSubject.subjects_abbr}
                    onChange={(e) =>
                      setNewSubject({ ...newSubject, subjects_abbr: e.target.value })
                    }
                    required
                    label="Subject Abbreviation"
                  />
                </div>
                <div className="col-md-3">
                  <CFormInput
                    type="text"
                    placeholder="Enter subject code"
                    value={newSubject.subject_code}
                    onChange={(e) => setNewSubject({ ...newSubject, subject_code: e.target.value })}
                    required
                    label="Subject Code"
                  />
                </div>
                <div className="col-md-3">
                  <CFormSelect
                    value={newSubject.type}
                    onChange={(e) => setNewSubject({ ...newSubject, type: e.target.value })}
                    label="Type"
                  >
                    <option value="main">Main</option>
                    <option value="elective">Elective</option>
                  </CFormSelect>
                </div>
                <div className="col-md-3">
                  <CFormSelect
                    value={newSubject.category}
                    onChange={(e) => setNewSubject({ ...newSubject, category: e.target.value })}
                    label="Category"
                  >
                    <option value="theory">Theory</option>
                    <option value="practical">Practical</option>
                  </CFormSelect>
                </div>
                <div className="col-md-4">
                  <CFormSelect
                    value={newSubject.part}
                    onChange={(e) => setNewSubject({ ...newSubject, part: e.target.value })}
                    label="Part"
                  >
                    <option value="">Select Part</option>
                    <option value="A">A</option>
                    <option value="B">B</option>
                  </CFormSelect>
                </div>
                <div className="col-md-4">
                  <CFormSelect
                    value={newSubject.compulsion}
                    onChange={(e) =>
                      setNewSubject({ ...newSubject, compulsion: e.target.value === 'true' })
                    }
                    label="Compulsion"
                  >
                    <option value="true">Required</option>
                    <option value="false">Optional</option>
                  </CFormSelect>
                </div>
                <div className="col-md-6">
                  <label className="form-label">Branch</label>
                  <Select
                    isMulti
                    name="branches"
                    options={getBranchOptions()}
                    className="basic-multi-select"
                    classNamePrefix="select"
                    value={getSelectedBranchValues()}
                    onChange={(selected) => {
                      const selectedBranches = selected ? selected.map((option) => option.value) : []
                      setNewSubject({ ...newSubject, branch: selectedBranches })
                    }}
                    components={{ Option, MultiValue }}
                    closeMenuOnSelect={false}
                    hideSelectedOptions={false}
                    styles={customStyles}
                    required
                  />
                </div>
              </div>
            </div>
            <CButton type="submit" color="primary" className="mt-3" disabled={isSubmitting}>
              {isSubmitting ? <CSpinner size="sm" /> : 'Create Subject'}
            </CButton>
          </CForm>
        </CCardBody>
      </CCard>

      <CCard className="mt-4">
        <CCardHeader>
          <strong>Subjects</strong>
        </CCardHeader>
        <CCardBody>
          {loading ? (
            <CSpinner />
          ) : error ? (
            <CAlert color="danger">{error}</CAlert>
          ) : (
            <CTable align="middle" hover responsive>
              <CTableHead>
                <CTableRow>
                  <CTableHeaderCell>Name</CTableHeaderCell>
                  <CTableHeaderCell>Code</CTableHeaderCell>
                  <CTableHeaderCell>Abbreviation</CTableHeaderCell>
                  <CTableHeaderCell>Type</CTableHeaderCell>
                  <CTableHeaderCell>Category</CTableHeaderCell>
                  <CTableHeaderCell>Part</CTableHeaderCell>
                  <CTableHeaderCell>Branch</CTableHeaderCell>
                  <CTableHeaderCell>Actions</CTableHeaderCell>
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {subjects.map((subject) => (
                  <CTableRow key={subject._id}>
                    <CTableDataCell>
                      <div className="fw">{subject.name}</div>
                    </CTableDataCell>
                    <CTableDataCell>{subject.subject_code}</CTableDataCell>
                    <CTableDataCell>{subject.subjects_abbr}</CTableDataCell>
                    <CTableDataCell>
                      <CBadge color={subject.type === 'main' ? 'primary' : 'success'}>
                        {formatSubjectType(subject.type)}
                      </CBadge>
                    </CTableDataCell>
                    <CTableDataCell>
                      <CBadge color={subject.category === 'theory' ? 'info' : 'warning'}>
                        {subject.category?.charAt(0).toUpperCase() + subject.category?.slice(1)}
                      </CBadge>
                    </CTableDataCell>
                    <CTableDataCell>
                      <CBadge color="secondary">{subject.part || 'N/A'}</CBadge>
                    </CTableDataCell>
                    <CTableDataCell style={branchCellStyles}>
                      <div style={{ position: 'relative', zIndex: expandedBranches === subject._id ? 9999 : 1 }}>
                        {subject.branch?.length > 0 && (
                          <>
                            <CBadge color="primary" shape="pill" className="me-1">
                              {subject.branch[0].name}
                            </CBadge>
                            {subject.branch.length > 1 && (
                              <CBadge
                                color="secondary"
                                shape="pill"
                                className="cursor-pointer"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setExpandedBranches(expandedBranches === subject._id ? null : subject._id)
                                }}
                                style={{ cursor: 'pointer' }}
                              >
                                +{subject.branch.length - 1}
                              </CBadge>
                            )}
                            {expandedBranches === subject._id && (
                              <div
                                style={branchListPopoverStyles}
                                onClick={(e) => e.stopPropagation()}
                              >
                                {subject.branch?.map((b) => (
                                  <div key={b._id} className="p-1" style={{
                                    borderBottom: '1px solid #eee',
                                    padding: '8px',
                                    '&:last-child': {
                                      borderBottom: 'none'
                                    }
                                  }}>
                                    <CBadge color="light" className="w-100 text-dark">
                                      {b.name}
                                    </CBadge>
                                  </div>
                                ))}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </CTableDataCell>
                    <CTableDataCell>
                      <CButton
                        color="info"
                        size="sm"
                        className="me-2"
                        onClick={() => {
                          setEditModal({ show: true, subject })
                          setEditSubjectData({
                            name: subject.name,
                            type: subject.type,
                            subjects_abbr: subject.subjects_abbr,
                            subject_code: subject.subject_code,
                            category: subject.category,
                            part: subject.part,
                            compulsion: subject.compulsion,
                            branch: subject.branch.map((b) => b._id),
                          })
                        }}
                      >
                        Edit
                      </CButton>
                      <CButton
                        color="danger"
                        size="sm"
                        onClick={() => setDeleteModal({ show: true, subject })}
                      >
                        Delete
                      </CButton>
                    </CTableDataCell>
                  </CTableRow>
                ))}
              </CTableBody>
            </CTable>
          )}
        </CCardBody>
      </CCard>

      <CModal visible={editModal.show} onClose={() => setEditModal({ show: false, subject: null })}>
        <CModalHeader closeButton>Edit Subject</CModalHeader>
        <CModalBody>
          <div className="row g-3">
            <div className="col-12">
              <CFormInput
                type="text"
                value={editSubjectData.name}
                onChange={(e) => setEditSubjectData({ ...editSubjectData, name: e.target.value })}
                label="Subject Name"
              />
            </div>
            <div className="col-md-6">
              <CFormInput
                type="text"
                value={editSubjectData.subject_code}
                onChange={(e) =>
                  setEditSubjectData({ ...editSubjectData, subject_code: e.target.value })
                }
                label="Subject Code"
              />
            </div>
            <div className="col-md-6">
              <CFormInput
                type="text"
                value={editSubjectData.subjects_abbr}
                onChange={(e) =>
                  setEditSubjectData({ ...editSubjectData, subjects_abbr: e.target.value })
                }
                label="Subject Abbreviation"
              />
            </div>
            <div className="col-md-4">
              <CFormSelect
                value={editSubjectData.type}
                onChange={(e) => setEditSubjectData({ ...editSubjectData, type: e.target.value })}
                label="Type"
              >
                <option value="main">Main</option>
                <option value="elective">Elective</option>
              </CFormSelect>
            </div>
            <div className="col-md-4">
              <CFormSelect
                value={editSubjectData.category}
                onChange={(e) =>
                  setEditSubjectData({ ...editSubjectData, category: e.target.value })
                }
                label="Category"
              >
                <option value="theory">Theory</option>
                <option value="practical">Practical</option>
              </CFormSelect>
            </div>
            <div className="col-md-4">
              <CFormSelect
                value={editSubjectData.part}
                onChange={(e) => setEditSubjectData({ ...editSubjectData, part: e.target.value })}
                label="Part"
              >
                <option value="">Select Part</option>
                <option value="A">A</option>
                <option value="B">B</option>
              </CFormSelect>
            </div>
            <div className="col-md-4">
              <CFormSelect
                value={editSubjectData.compulsion}
                onChange={(e) =>
                  setEditSubjectData({ ...editSubjectData, compulsion: e.target.value === 'true' })
                }
                label="Compulsion"
              >
                <option value="true">Required</option>
                <option value="false">Optional</option>
              </CFormSelect>
            </div>
            <div className="col-12">
              <label className="form-label">Branch</label>
              <Select
                isMulti
                name="branches"
                options={getBranchOptions()}
                className="basic-multi-select"
                classNamePrefix="select"
                value={getBranchOptions().filter((option) =>
                  editSubjectData.branch.includes(option.value),
                )}
                onChange={(selected) => {
                  const selectedBranches = selected ? selected.map((option) => option.value) : []
                  setEditSubjectData({ ...editSubjectData, branch: selectedBranches })
                }}
                components={{ Option, MultiValue }}
                closeMenuOnSelect={false}
                hideSelectedOptions={false}
                styles={customStyles}
              />
            </div>
          </div>
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setEditModal({ show: false, subject: null })}>
            Cancel
          </CButton>
          <CButton color="primary" onClick={handleEdit}>
            Save Changes
          </CButton>
        </CModalFooter>
      </CModal>

      <CModal
        visible={deleteModal.show}
        onClose={() => setDeleteModal({ show: false, subject: null })}
      >
        <CModalHeader closeButton>Delete Subject</CModalHeader>
        <CModalBody>
          Are you sure you want to delete the subject &quot;{deleteModal.subject?.name}&quot;?
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setDeleteModal({ show: false, subject: null })}>
            Cancel
          </CButton>
          <CButton color="danger" onClick={handleDelete}>
            Delete
          </CButton>
        </CModalFooter>
      </CModal>
    </div>
  )
}

export default CreateSubject
