import React, { useState, useEffect } from 'react';
import axios from 'axios';

const AllocationTable = () => {
    const [allocations, setAllocations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Fetch allocations from API
    useEffect(() => {
        axios.get('http://localhost:5000/api/allocations')
            .then((res) => {
                console.log('Allocations fetched:', res.data);
                setAllocations(Array.isArray(res.data) ? res.data : []);
                setLoading(false);
            })
            .catch((error) => {
                console.error('Error fetching allocations:', error);
                setError('Failed to load allocations.');
                setLoading(false);
            });
    }, []);

    // Handle delete operation
    const handleDelete = (id) => {
        axios.delete(`http://localhost:5000/api/allocations/${id}`)
            .then(() => {
                setAllocations((prev) => prev.filter((allocation) => allocation._id !== id));
            })
            .catch((error) => {
                console.error('Error deleting allocation:', error);
            });
    };

    if (loading) {
        return <div>Loading...</div>;
    }

    if (error) {
        return <div>{error}</div>;
    }

    return (
        <table>
            <thead>
                <tr>
                    <th>Branch</th>
                    <th>Subject</th>
                    <th>Faculty</th>
                    <th>Class</th>
                    <th>Batch</th>
                    <th>Division</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
                {allocations.map((allocation) => (
                    <tr key={allocation._id}>
                        <td>{allocation.branch?.name || 'N/A'}</td>
                        <td>{allocation.subject?.name || 'N/A'}</td>
                        <td>{allocation.faculty?.name || 'N/A'}</td>
                        <td>{allocation.class || 'N/A'}</td>
                        <td>{allocation.batch || 'N/A'}</td>
                        <td>{allocation.division || 'N/A'}</td>
                        <td>
                            <button onClick={() => (window.location.href = `/edit-allocation/${allocation._id}`)}>
                                Edit
                            </button>
                            <button onClick={() => handleDelete(allocation._id)}>Delete</button>
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
};

export default AllocationTable;
