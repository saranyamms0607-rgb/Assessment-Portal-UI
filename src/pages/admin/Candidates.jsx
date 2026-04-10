import { useState, useEffect } from 'react';
import {
    Plus, Search, Mail, User, Phone, Hash,
    Users, Trash2, Edit, X, MoreVertical,
    CheckCircle, XCircle, Link as LinkIcon, Copy
} from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../../services/api';
import './Candidates.css';
import Pagination from '../../components/Pagination';

const Candidates = () => {
    const [candidates, setCandidates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [selectedCandidate, setSelectedCandidate] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const pageSize = 10;

    const [formData, setFormData] = useState({
        email: '',
        first_name: '',
        last_name: '',
        phone: '',
        section: '',
    });

    const [sections, setSections] = useState([]);

    const [selectedCandidates, setSelectedCandidates] = useState([]);
    const [exams, setExams] = useState([]);
    const [selectedExamId, setSelectedExamId] = useState('');
    const [isSending, setIsSending] = useState(false);
    const [selectedSectionFilter, setSelectedSectionFilter] = useState('');

    useEffect(() => {
        fetchCandidates();
        fetchExams();
        fetchSections();
    }, []);

    const fetchSections = async () => {
        try {
            const response = await api.get('/questions/sections/');
            setSections(response.data.results || response.data);
        } catch (error) {
            console.error("Failed to load sections", error);
        }
    };

    const fetchExams = async () => {
        try {
            const response = await api.get('/exams/');
            // Only show active exams
            setExams((response.data.results || response.data).filter(e => e.is_active));
        } catch (error) {
            console.error("Failed to load exams", error);
        }
    };

    const fetchCandidates = async () => {
        try {
            setLoading(true);
            const response = await api.get('/auth/candidates/', {
                params: { _t: new Date().getTime() }
            });
            setCandidates(response.data.results || response.data);
        } catch (error) {
            toast.error("Failed to load candidates");
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        setSearchTerm(e.target.value);
        setCurrentPage(1);
    };

    const filteredCandidates = candidates.filter(c => {
        const matchesSearch = c.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            c.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            c.roll_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            c.phone?.includes(searchTerm);

        const matchesSection = selectedSectionFilter
            ? (c.section && c.section.toString() === selectedSectionFilter)
            : true;

        return matchesSearch && matchesSection;
    });

    const paginatedCandidates = filteredCandidates.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    const resetForm = () => {
        setFormData({
            email: '',
            first_name: '',
            last_name: '',
            phone: '',
            section: '',
        });
        setIsEditMode(false);
        setSelectedCandidate(null);
    };

    const openModal = (candidate = null) => {
        if (candidate) {
            setIsEditMode(true);
            setSelectedCandidate(candidate);
            setFormData({
                email: candidate.email || '',
                first_name: candidate.first_name || '',
                last_name: candidate.last_name || '',
                phone: candidate.phone || '',
                section: candidate.section || '',
            });
        } else {
            resetForm();
        }
        setIsModalOpen(true);
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this candidate?")) return;
        try {
            await api.delete(`/auth/candidates/${id}/`);
            toast.success("Candidate deleted successfully");
            fetchCandidates();
        } catch (error) {
            toast.error("Failed to delete candidate");
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Validation: Phone number must be 10 digits
        if (formData.phone && !/^\d{10}$/.test(formData.phone)) {
            toast.error("Phone number must be exactly 10 digits");
            return;
        }

        try {
            const payload = {
                email: formData.email,
                phone: formData.phone,
                first_name: formData.first_name,
                last_name: formData.last_name,
                full_name: `${formData.first_name} ${formData.last_name}`.trim(),
                section: formData.section || null,
            };

            if (isEditMode) {
                await api.patch(`/auth/candidates/${selectedCandidate.id}/`, payload);
                toast.success("Candidate updated successfully");
            } else {
                await api.post('/auth/candidates/', payload);
                toast.success("Candidate added successfully");
            }
            setIsModalOpen(false);
            fetchCandidates();
            resetForm();
        } catch (error) {
            console.error("Submit error:", error.response?.data);
            const errorData = error.response?.data || {};
            let errorMsg = "Operation failed";

            if (typeof errorData === 'object') {
                errorMsg = Object.values(errorData).flat().join(', ') || errorMsg;
            }

            toast.error(errorMsg);
        }
    };
    const toggleCandidateSelection = (candidateId) => {
        setSelectedCandidates(prev =>
            prev.includes(candidateId)
                ? prev.filter(id => id !== candidateId)
                : [...prev, candidateId]
        );
    };

    const toggleAllSelection = () => {
        if (selectedCandidates.length === filteredCandidates.length) {
            setSelectedCandidates([]);
        } else {
            setSelectedCandidates(filteredCandidates.map(c => c.id));
        }
    };

    const handleSendMail = async () => {
        if (selectedCandidates.length === 0) {
            toast.warning("Please select at least one candidate");
            return;
        }
        if (!selectedExamId) {
            toast.warning("Please select an exam to send");
            return;
        }

        try {
            setIsSending(true);
            const response = await api.post(`/exams/${selectedExamId}/assign-candidates/`, {
                candidate_ids: selectedCandidates,
                send_email: true
            });

            if (response.data.email_warnings) {
                toast.warning(`Invites sent, but ${response.data.email_warnings.length} emails failed.`);
                console.warn("Email failures:", response.data.email_warnings);
            } else {
                toast.success(`Exam invitation sent to ${selectedCandidates.length} candidates`);
            }

            setSelectedCandidates([]);
            setSelectedExamId('');
        } catch (error) {
            console.error("Send mail error:", error);
            const errorMsg = error.response?.data?.error || error.response?.data?.detail || "Failed to send invitations";
            toast.error(errorMsg);
        } finally {
            setIsSending(false);
        }
    };

    const handleCopyLink = () => {
        const registrationUrl = `${window.location.origin}/register`;
        navigator.clipboard.writeText(registrationUrl);
        toast.info("Registration link copied to clipboard: " + registrationUrl);
    };

    return (
        <div className="candidates-container">
            <div className="candidates-toolbar">
                <div className="toolbar-title">
                    <Users size={24} className="text-primary" />
                    <span className="count-badge">{filteredCandidates.length}</span>
                </div>

                <div className="toolbar-actions">
                    {selectedCandidates.length > 0 && (
                        <div className="bulk-actions-area">
                            <select
                                className="exam-select-dropdown"
                                value={selectedExamId}
                                onChange={(e) => setSelectedExamId(e.target.value)}
                            >
                                <option value="">Select Exam</option>
                                {exams.map(exam => (
                                    <option key={exam.id} value={exam.id}>{exam.title}</option>
                                ))}
                            </select>
                            <button
                                className="btn-secondary mail-btn"
                                onClick={handleSendMail}
                                disabled={isSending || !selectedExamId}
                            >
                                <Mail size={18} />
                                {isSending ? 'Sending...' : 'Send Mail'}
                            </button>
                        </div>
                    )}
                    <div className="search-wrapper">
                        <Search size={18} className="search-icon-inside" />
                        <input
                            type="text"
                            className="search-input"
                            placeholder="Search by name, email, roll..."
                            value={searchTerm}
                            onChange={handleSearch}
                        />
                    </div>

                    <div className="filter-wrapper">
                        <select
                            className="section-filter"
                            value={selectedSectionFilter}
                            onChange={(e) => {
                                setSelectedSectionFilter(e.target.value);
                                setCurrentPage(1);
                            }}
                        >
                            <option value="">All Sections</option>
                            {sections.map(sec => (
                                <option key={sec.id} value={sec.id}>{sec.name}</option>
                            ))}
                        </select>
                    </div>

                    <button className="btn-secondary" onClick={handleCopyLink} title="Copy registration link for students">
                        <LinkIcon size={18} />
                        Link
                    </button>

                    <button className="btn-primary" onClick={() => openModal()}>
                        <Plus size={18} />
                        Add
                    </button>
                </div>
            </div>

            <div className="table-responsive">
                <table className="custom-table">
                    <thead>
                        <tr>
                            <th style={{ width: '40px' }}>
                                <input
                                    type="checkbox"
                                    checked={selectedCandidates.length === filteredCandidates.length && filteredCandidates.length > 0}
                                    onChange={toggleAllSelection}
                                />
                            </th>
                            <th>Candidate</th>
                            <th>Section</th>
                            <th>Email / Phone</th>
                            <th>Roll Number</th>
                            <th>Created On</th>
                            <th style={{ textAlign: 'center' }}>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan="5" style={{ textAlign: 'center', padding: '2rem' }}>Loading candidates...</td></tr>
                        ) : paginatedCandidates.length > 0 ? (
                            paginatedCandidates.map((candidate) => (
                                <tr key={candidate.id} className={selectedCandidates.includes(candidate.id) ? 'row-selected' : ''}>
                                    <td>
                                        <input
                                            type="checkbox"
                                            checked={selectedCandidates.includes(candidate.id)}
                                            onChange={() => toggleCandidateSelection(candidate.id)}
                                        />
                                    </td>
                                    <td>
                                        <div className="candidate-avatar-cell">
                                            <div className="avatar-initial">
                                                {candidate.full_name?.charAt(0).toUpperCase()}
                                            </div>
                                            <div className="candidate-name-info">
                                                <span className="name-text">{candidate.full_name}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td>
                                        {candidate.section_name ? (
                                            <span className="group-pill">{candidate.section_name}</span>
                                        ) : (
                                            <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>Not assigned</span>
                                        )}
                                    </td>
                                    <td>
                                        <div className="email-block">
                                            <Mail size={14} />
                                            {candidate.email}
                                        </div>
                                        {candidate.phone && (
                                            <div className="email-block" style={{ marginTop: '4px', fontSize: '0.75rem' }}>
                                                <Phone size={12} />
                                                {candidate.phone}
                                            </div>
                                        )}
                                    </td>
                                    <td>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            <Hash size={14} style={{ color: '#94a3b8' }} />
                                            {candidate.roll_number || 'N/A'}
                                        </div>
                                    </td>
                                    <td>
                                        <div style={{ fontSize: '0.85rem', color: '#64748b' }}>
                                            {new Date(candidate.created_at).toLocaleDateString()}
                                        </div>
                                    </td>
                                    <td>
                                        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
                                            <button className="icon-btn" onClick={() => openModal(candidate)} title="Edit">
                                                <Edit size={16} />
                                            </button>
                                            <button className="icon-btn text-red" onClick={() => handleDelete(candidate.id)} title="Delete">
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr><td colSpan="5" style={{ textAlign: 'center', padding: '3rem' }}>No candidates found.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            {filteredCandidates.length > pageSize && (
                <Pagination
                    currentPage={currentPage}
                    totalCount={filteredCandidates.length}
                    pageSize={pageSize}
                    onPageChange={page => setCurrentPage(page)}
                />
            )}

            {/* Add/Edit Candidate Modal */}
            {isModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3>{isEditMode ? 'Edit Candidate' : 'Add New Candidate'}</h3>
                            <button className="close-btn" onClick={() => setIsModalOpen(false)}>
                                <X size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="modal-body">
                                <div className="form-grid">
                                    <div className="form-field">
                                        <label>First Name</label>
                                        <input
                                            type="text"
                                            required
                                            value={formData.first_name}
                                            onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                                            placeholder="John"
                                        />
                                    </div>
                                    <div className="form-field">
                                        <label>Last Name</label>
                                        <input
                                            type="text"
                                            required
                                            value={formData.last_name}
                                            onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                                            placeholder="Doe"
                                        />
                                    </div>
                                    <div className="form-field form-group-full">
                                        <label>Email Address</label>
                                        <input
                                            type="email"
                                            required
                                            value={formData.email}
                                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                            placeholder="john@example.com"
                                        />
                                    </div>
                                    <div className="form-field">
                                        <label>Phone Number (10 digits)</label>
                                        <input
                                            type="text"
                                            maxLength="10"
                                            value={formData.phone}
                                            onChange={(e) => {
                                                const val = e.target.value.replace(/\D/g, '');
                                                if (val.length <= 10) setFormData({ ...formData, phone: val });
                                            }}
                                            placeholder="1234567890"
                                        />
                                    </div>
                                    <div className="form-field">
                                        <label>Roll Number</label>
                                        <input
                                            type="text"
                                            disabled
                                            value={isEditMode ? (selectedCandidate?.roll_number || '') : 'Auto-generated'}
                                            style={{ backgroundColor: '#f8fafc', color: '#94a3b8', cursor: 'not-allowed' }}
                                        />
                                    </div>
                                    <div className="form-field form-group-full">
                                        <label>Section</label>
                                        <select
                                            value={formData.section}
                                            onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                                        >
                                            <option value="">Select Section (Optional)</option>
                                            {sections.map(sec => (
                                                <option key={sec.id} value={sec.id}>{sec.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>
                            <div className="form-footer">
                                <button type="button" className="btn-cancel" onClick={() => setIsModalOpen(false)}>Cancel</button>
                                <button type="submit" className="btn-save">
                                    {isEditMode ? 'Update Candidate' : 'Save Candidate'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Candidates;
