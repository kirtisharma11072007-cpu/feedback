import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import axios from 'axios';
import Select from 'react-select';
import { useNavigate } from 'react-router-dom';
import { Form, Button, Container, Row, Col, Spinner, Alert } from 'react-bootstrap';
import { toast } from 'react-toastify';

const AllocationForm = ({ editMode = false, allocationId, classes = [] }) => {
    const [formData, setFormData] = useState({
        branch: '',
        subject: '',
        teacher: '',
        batch: '',
        division: '',
        year: '',
    });
    const [branches, setBranches] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [faculties, setFaculties] = useState([]);
    const [batches, setBatches] = useState([]);
    const [divisions, setDivisions] = useState([]);
    const [years, setYears] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const navigate = useNavigate();

    useEffect(() => {
        setLoading(true);
        Promise.all([
            axios.get('http://localhost:5000/api/branches'),
            axios.get('http://localhost:5000/api/subjects'),
            axios.get('http://localhost:5000/api/registers'),
            axios.get('http://localhost:5000/api/batches'),
            axios.get('http://localhost:5000/api/divisions'),
            axios.get('http://localhost:5000/api/years'),
        ])
            .then(([branchRes, subjectRes, teacherRes, batchRes, divisionRes, yearRes]) => {
                setBranches(branchRes.data.map((item) => ({ value: item._id, label: item.name })));
                setSubjects(subjectRes.data.map((item) => ({ value: item._id, label: item.name })));
                setFaculties(teacherRes.data.map((item) => ({ value: item.id, label: item.name })));
                setBatches(batchRes.data.map((item) => ({ value: item.id, label: item.name })));
                setDivisions(divisionRes.data.map((item) => ({ value: item.id, label: item.name })));
                setYears(yearRes.data.map((item) => ({ value: item.id, label: item.name })));
                setLoading(false);

                if (editMode && allocationId) {
                    axios.get(`/api/allocations/${allocationId}`).then((res) => {
                        const data = res.data;
                        setFormData({
                            branch: data.branch || '',
                            subject: data.subject || '',
                            teacher: data.teacher || '',
                            batch: data.batch || '',
                            division: data.division || '',
                            year: data.year || '',
                        });
                    });
                }
            })
            .catch((err) => {
                setError('Error fetching data');
                setLoading(false);
            });
    }, [editMode, allocationId]);

    const handleSelectChange = (field, selectedOption) => {
        setFormData((prev) => ({
            ...prev,
            [field]: selectedOption ? selectedOption.value : '',
        }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        console.log('Form submitted'); // Check if the submit handler is triggered

        // Validate form data
        const isFormValid = Object.values(formData).every((field) => field && field.trim() !== '');
        if (!isFormValid) {
            toast.error('Please fill all required fields.');
            setIsSubmitting(false); // Re-enable button if validation fails
            return;
        }

        setIsSubmitting(true);

        const url = editMode ? `/api/allocations/${allocationId}` : '/api/allocations';
        const method = editMode ? 'put' : 'post';

        axios[method](url, formData)
            .then(() => {
                toast.success('Allocation saved!');
                navigate('/admin-dashboard'); // Ensure this navigates to the correct route
            })
            .catch((error) => {
                console.error('Error saving allocation:', error);
                toast.error('Error saving allocation: ' + (error.response?.data?.message || error.message));
            })
            .finally(() => {
                setIsSubmitting(false); // Re-enable button once request is complete
            });
    };

    if (loading) {
        return (
            <Container className="text-center mt-5">
                <Spinner animation="border" role="status" />
                <p>Loading...</p>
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
                    <h3 className="text-center mb-4">{editMode ? 'Edit Allocation' : 'Create Allocation'}</h3>
                    <Form onSubmit={handleSubmit}>
                        <Form.Group className="mb-3">
                            <Form.Label>Branch</Form.Label>
                            <Select
                                options={branches}
                                onChange={(e) => handleSelectChange('branch', e)}
                                value={branches.find((branch) => branch.value === formData.branch) || null}
                            />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Subject</Form.Label>
                            <Select
                                options={subjects}
                                onChange={(e) => handleSelectChange('subject', e)}
                                value={subjects.find((subject) => subject.value === formData.subject) || null}
                            />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Teacher</Form.Label>
                            <Select
                                options={faculties}
                                onChange={(e) => handleSelectChange('teacher', e)}
                                value={faculties.find((teacher) => teacher.value === formData.teacher) || null}
                            />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Batch</Form.Label>
                            <Select
                                options={batches}
                                onChange={(e) => handleSelectChange('batch', e)}
                                value={batches.find((batch) => batch.value === formData.batch) || null}
                            />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Division</Form.Label>
                            <Select
                                options={divisions}
                                onChange={(e) => handleSelectChange('division', e)}
                                value={divisions.find((division) => division.value === formData.division) || null}
                            />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Year</Form.Label>
                            <Select
                                options={years}
                                onChange={(e) => handleSelectChange('year', e)}
                                value={years.find((year) => year.value === formData.year) || null}
                            />
                        </Form.Group>
                        <Button type="submit" variant="primary" disabled={isSubmitting} className="w-100">
                            {isSubmitting ? 'Saving...' : 'Submit'}
                        </Button>
                    </Form>
                </Col>
            </Row>
        </Container>
    );
};

AllocationForm.propTypes = {
    editMode: PropTypes.bool,
    allocationId: PropTypes.string,
    classes: PropTypes.array,
};

export default AllocationForm;
