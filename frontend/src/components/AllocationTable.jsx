import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
    CTable,
    CTableHead,
    CTableBody,
    CTableRow,
    CTableHeaderCell,
    CTableDataCell,
    CButton,
    CSpinner,
    CAlert,
    CModal,
    CModalHeader,
    CModalBody,
    CModalFooter,
} from '@coreui/react';
import { toast } from 'react-toastify';

const AllocationTable = () => {
    const [allocations, setAllocations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [deleteModal, setDeleteModal] = useState({ show: false, id: null });
    const navigate = useNavigate();

    const fetchAllocations = async () => {
        try {
            setLoading(true);
            setError(null);
            console.log('Fetching allocations...'); // Debug log
            const response = await axios.get('http://localhost:5000/api/allocations');

            console.log('Response:', response.data); // Debug log

            if (!response.data) {
                throw new Error('No data received from server');
            }

            setAllocations(Array.isArray(response.data) ? response.data : []);
            console.log('Allocations set:', response.data); // Debug log
        } catch (error) {
            console.error('Error fetching allocations:', error);
            setError(error.response?.data?.message || error.message || 'Failed to load allocations.');
            toast.error('Error loading allocations');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAllocations();
    }, []);

    const handleEdit = (id) => {
        navigate(`/allocation/edit/${id}`);
    };

    const handleDelete = async (id) => {
        try {
            await axios.delete(`http://localhost:5000/api/allocations/${id}`);
            toast.success('Allocation deleted successfully');
            setDeleteModal({ show: false, id: null });
            fetchAllocations(); // Refresh the table
        } catch (error) {
            console.error('Error deleting allocation:', error);
            toast.error(error.response?.data?.message || 'Failed to delete allocation');
        }
    };

    const renderCell = (data) => {
        if (!data) return 'N/A';
        return typeof data === 'object' && data.name ? data.name : data;
    };

    if (loading) {
        return (
            <div className="text-center p-5">
                <CSpinner color="primary" />
                <p className="mt-2">Loading allocations...</p>
            </div>
        );
    }

    if (error) {
        return (
            <CAlert color="danger" className="m-3">
                <h4>Error Loading Allocations</h4>
                <p>{error}</p>
                <CButton
                    color="danger"
                    variant="outline"
                    onClick={fetchAllocations}
                >
                    Retry
                </CButton>
            </CAlert>
        );
    }

    return (
        <>
            <div className="table-responsive">
                <CTable hover bordered>
                    <CTableHead>
                        <CTableRow>
                            <CTableHeaderCell>Branch</CTableHeaderCell>
                            <CTableHeaderCell>Subject</CTableHeaderCell>
                            <CTableHeaderCell>Faculty</CTableHeaderCell>
                            <CTableHeaderCell>Batch</CTableHeaderCell>
                            <CTableHeaderCell>Division</CTableHeaderCell>
                            <CTableHeaderCell>Year</CTableHeaderCell>
                            <CTableHeaderCell>Actions</CTableHeaderCell>
                        </CTableRow>
                    </CTableHead>
                    <CTableBody>
                        {allocations.map((allocation) => (
                            <CTableRow key={allocation._id}>
                                <CTableDataCell>{renderCell(allocation.branch_id)}</CTableDataCell>
                                <CTableDataCell>{renderCell(allocation.subject_name)}</CTableDataCell>
                                <CTableDataCell>{renderCell(allocation.register_id)}</CTableDataCell>
                                <CTableDataCell>{renderCell(allocation.batch_id)}</CTableDataCell>
                                <CTableDataCell>{renderCell(allocation.division_id)}</CTableDataCell>
                                <CTableDataCell>{renderCell(allocation.year_id)}</CTableDataCell>
                                <CTableDataCell>
                                    <div className="d-flex gap-2">
                                        <CButton
                                            color="primary"
                                            size="sm"
                                            onClick={() => handleEdit(allocation._id)}
                                        >
                                            Edit
                                        </CButton>
                                        <CButton
                                            color="danger"
                                            size="sm"
                                            onClick={() => setDeleteModal({
                                                show: true,
                                                id: allocation._id
                                            })}
                                        >
                                            Delete
                                        </CButton>
                                    </div>
                                </CTableDataCell>
                            </CTableRow>
                        ))}
                    </CTableBody>
                </CTable>
                {allocations.length === 0 && (
                    <div className="text-center p-3">
                        <p>No allocations found</p>
                    </div>
                )}
            </div>

            {/* Delete Confirmation Modal */}
            <CModal
                visible={deleteModal.show}
                onClose={() => setDeleteModal({ show: false, id: null })}
            >
                <CModalHeader closeButton>Confirm Delete</CModalHeader>
                <CModalBody>
                    Are you sure you want to delete this allocation?
                </CModalBody>
                <CModalFooter>
                    <CButton
                        color="secondary"
                        onClick={() => setDeleteModal({ show: false, id: null })}
                    >
                        Cancel
                    </CButton>
                    <CButton
                        color="danger"
                        onClick={() => handleDelete(deleteModal.id)}
                    >
                        Delete
                    </CButton>
                </CModalFooter>
            </CModal>
        </>
    );
};

export default AllocationTable;
