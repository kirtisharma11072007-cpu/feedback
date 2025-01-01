import { useState, useEffect } from 'react';
import PropTypes from 'prop-types'; // Import PropTypes
import axios from 'axios';

const AllocationForm = ({ editMode = false, allocationId, classes = [] }) => {
    const [formData, setFormData] = useState({
        branch: '',
        subject: '',
        teacher: '',
        class: '',
        batch: '',
        division: '',
    });
    const [branches, setBranches] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [faculties, setFaculties] = useState([]);
    const [loading, setLoading] = useState(true); // Track loading state
    const [error, setError] = useState(null); // Track error state

    useEffect(() => {
        setLoading(true);
        Promise.all([
            axios.get('http://localhost:5000/api/branches'),
            axios.get('http://localhost:5000/api/subjects'),
            axios.get('http://localhost:5000/api/teachers'),
        ])
            .then(([branchRes, subjectRes, teacherRes]) => {
                setBranches(branchRes.data);
                setSubjects(subjectRes.data);
                setFaculties(teacherRes.data);
                setLoading(false);
                if (editMode) {
                    axios.get(`/api/allocations/${allocationId}`).then((res) => {
                        setFormData(res.data);
                    });
                }
            })
            .catch((err) => {
                setError('Error fetching data');
                setLoading(false);
            });
    }, [editMode, allocationId]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!formData.branch || !formData.subject || !formData.teacher || !formData.class) {
            alert('Please fill all required fields.');
            return;
        }
        const url = editMode ? `/api/allocations/${allocationId}` : '/api/allocations';
        const method = editMode ? 'put' : 'post';
        axios[method](url, formData)
            .then(() => alert('Allocation saved!'))
            .catch((error) => {
                alert('Error saving allocation: ' + error.message);
            });
    };

    if (loading) {
        return <div>Loading...</div>;
    }

    if (error) {
        return <div>{error}</div>;
    }

    return (
        <form onSubmit={handleSubmit}>
            <label>Branch</label>
            <select name="branch" value={formData.branch} onChange={handleChange}>
                <option value="">Select Branch</option>
                {branches.map((branch) => (
                    <option key={branch._id} value={branch._id}>
                        {branch.name}
                    </option>
                ))}
            </select>

            <label>Subject</label>
            <select name="subject" value={formData.subject} onChange={handleChange}>
                <option value="">Select Subject</option>
                {subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                        {subject.name}
                    </option>
                ))}
            </select>

            <label>Teacher</label>
            <select name="teacher" value={formData.teacher} onChange={handleChange}>
                <option value="">Select Faculty</option>
                {faculties.map((teacher) => (
                    <option key={teacher.id} value={teacher.id}>
                        {teacher.name}
                    </option>
                ))}
            </select>

            <label>Class</label>
            <select name="class" value={formData.class} onChange={handleChange}>
                <option value="">Select Class</option>
                {classes.map((classItem) => (
                    <option key={classItem.id} value={classItem.id}>
                        {classItem.name}
                    </option>
                ))}
            </select>

            <label>Batch</label>
            <input
                type="text"
                name="batch"
                value={formData.batch}
                onChange={handleChange}
            />

            <label>Division</label>
            <input
                type="text"
                name="division"
                value={formData.division}
                onChange={handleChange}
            />

            <br />
            <button type="submit">Submit</button>
        </form>
    );
};

AllocationForm.propTypes = {
    editMode: PropTypes.bool,
    allocationId: PropTypes.string,
    classes: PropTypes.array,
};

export default AllocationForm;
