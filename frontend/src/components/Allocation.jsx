import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Select from 'react-select';
import { Form, Button, Container, Row, Col, Spinner, Alert } from 'react-bootstrap';
import { toast } from 'react-toastify';

const AllocationForm = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const editMode = Boolean(id);

    const [formData, setFormData] = useState({
        branch: '',
        subject: '',
        register: '',
        batch: '',
        division: '',
        year: '',
    });

    const [options, setOptions] = useState({
        branches: [],
        subjects: [],
        faculties: [],
        batches: [],
        divisions: [],
        years: [],
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Fetch all necessary data and pre-fill form if in edit mode
    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                setError(null);

                // Fetch all dropdown options
                const [
                    branchRes,
                    subjectRes,
                    teacherRes,
                    batchRes,
                    divisionRes,
                    yearRes
                ] = await Promise.all([
                    axios.get('http://localhost:5000/api/branches'),
                    axios.get('http://localhost:5000/api/subjects'),
                    axios.get('http://localhost:5000/api/registers/teachers'),
                    axios.get('http://localhost:5000/api/batches'),
                    axios.get('http://localhost:5000/api/divisions'),
                    axios.get('http://localhost:5000/api/years'),
                ]);

                if (!branchRes.data || !subjectRes.data || !teacherRes.data ||
                    !batchRes.data || !divisionRes.data || !yearRes.data) {
                    throw new Error('Invalid data received from server');
                }

                // Set options for dropdowns
                setOptions({
                    branches: branchRes.data.map(item => ({ value: item._id, label: item.name })),
                    subjects: subjectRes.data.map(item => ({ value: item._id, label: item.name })),
                    faculties: teacherRes.data.map(item => ({ value: item._id, label: item.name })),
                    batches: batchRes.data.map(item => ({ value: item._id, label: item.name })),
                    divisions: divisionRes.data.map(item => ({ value: item._id, label: item.name })),
                    years: yearRes.data.map(item => ({ value: item._id, label: item.name })),
                });

                // If in edit mode, fetch and set existing allocation data
                if (editMode) {
                    const allocationRes = await axios.get(`http://localhost:5000/api/allocations/${id}`);
                    if (!allocationRes.data) {
                        throw new Error('Failed to fetch allocation data');
                    }
                    const data = allocationRes.data;

                    setFormData({
                        branch: data.branch_id?._id || '',
                        subject: data.subject_id?._id || '',
                        register: data.register_id?._id || '',
                        batch: data.batch_id?._id || '',
                        division: data.division_id?._id || '',
                        year: data.year_id?._id || '',
                    });
                }
            } catch (error) {
                console.error('Error fetching data:', error);
                setError(error.response?.data?.message || 'Failed to load necessary data');
                toast.error('Error loading form data: ' + (error.response?.data?.message || error.message));
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [editMode, id]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            const selectedSubject = options.subjects.find(sub => sub.value === formData.subject);
            if (!selectedSubject) {
                throw new Error('Please select a subject');
            }

            const payload = {
                branch_id: formData.branch,
                subject_id: formData.subject,
                register_id: formData.register,
                subject_name: selectedSubject.label,
                batch_id: formData.batch,
                division_id: formData.division,
                year_id: formData.year,
            };

            // Fix the URL and navigation
            const url = editMode 
                ? `http://localhost:5000/api/allocations/${id}`
                : 'http://localhost:5000/api/allocations';

            await axios({
                method: editMode ? 'put' : 'post',
                url,
                data: payload,
            });

            toast.success(`Allocation ${editMode ? 'updated' : 'created'} successfully!`);
            navigate('/view-allocation');  // Make sure this matches your route
        } catch (error) {
            console.error('Error saving allocation:', error);
            toast.error(error.response?.data?.message || 'Failed to save allocation');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSelectChange = (field, selectedOption) => {
        setFormData(prev => ({
            ...prev,
            [field]: selectedOption ? selectedOption.value : '',
        }));
    };

    if (loading) {
        return (
            <Container className="text-center mt-5">
                <Spinner animation="border" role="status" />
                <p>Loading form data...</p>
            </Container>
        );
    }

    if (error) {
        return (
            <Container className="mt-5">
                <Alert variant="danger">{error}</Alert>
            </Container>
        );
    }

    return (
        <Container className="mt-5">
            <Row>
                <Col md={{ span: 8, offset: 2 }}>
                    <h3 className="text-center mb-4">
                        {editMode ? 'Edit Allocation' : 'Create Allocation'}
                    </h3>
                    <Form onSubmit={handleSubmit}>
                        {[
                            { label: 'Branch', key: 'branch', options: options.branches },
                            { label: 'Subject', key: 'subject', options: options.subjects },
                            { label: 'Faculty', key: 'register', options: options.faculties },
                            { label: 'Batch', key: 'batch', options: options.batches },
                            { label: 'Division', key: 'division', options: options.divisions },
                            { label: 'Year', key: 'year', options: options.years }
                        ].map(({ label, key, options }) => (
                            <Form.Group key={key} className="mb-3">
                                <Form.Label>{label}</Form.Label>
                                <Select
                                    options={options}
                                    value={options.find(opt => opt.value === formData[key]) || null}
                                    onChange={(option) => handleSelectChange(key, option)}
                                    isSearchable
                                    placeholder={`Select ${label}`}
                                />
                            </Form.Group>
                        ))}
                        <Button
                            type="submit"
                            variant="primary"
                            disabled={isSubmitting}
                            className="w-100"
                        >
                            {isSubmitting ? 'Saving...' : (editMode ? 'Update' : 'Submit')}
                        </Button>
                    </Form>
                </Col>
            </Row>
        </Container>
    );
};

export default AllocationForm;
