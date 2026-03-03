import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import {
    Plus, Settings, ChevronDown, Eye, History,
    Edit, XCircle, Trash2, FileText, Search, RotateCcw, Printer, Power,
    ArrowUpAz, ArrowDownZa, ArrowUp10, ArrowDown10, ArrowUp01, ArrowDown01,
    Link as LinkIcon, Copy
} from 'lucide-react';
import { toast } from 'react-toastify';
import { format } from 'date-fns';
import ExamPreview from './components/ExamPreview';
import ConfirmModal from '../../components/ConfirmModal';
import Pagination from '../../components/Pagination';
import './Exams.css';

const stripHtml = (html) => {
    if (!html) return "";
    const tmp = document.createElement("DIV");
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || "";
};

const RowActionMenu = ({ exam, onDelete, onPreview, onPrint, onEnd }) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);
    const navigate = useNavigate();

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const menuItems = [
        { label: 'Assessment Preview', icon: <Eye size={16} />, onClick: () => onPreview(exam), disabled: !exam.is_active },
        {
            label: exam.is_active ? 'End Assessment' : 'Activate Assessment',
            icon: <Power size={16} />,
            onClick: () => onEnd(exam),
            className: exam.is_active ? '' : 'text-success'
        },
        { label: 'Print Assessment', icon: <Printer size={16} />, onClick: () => onPrint(exam), disabled: !exam.is_active },
        { label: 'Edit', icon: <Edit size={16} />, onClick: () => navigate(`/admin/exams/edit/${exam.id}`), disabled: !exam.is_active },
        { label: 'Delete', icon: <Trash2 size={16} />, onClick: () => onDelete(exam.id), variant: 'danger' },
    ];

    return (
        <div className="action-menu-container" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`action-settings-btn ${isOpen ? 'active' : ''}`}
            >
                <Settings size={18} />
                <ChevronDown size={14} />
            </button>

            {isOpen && (
                <div className="exam-action-dropdown">
                    {menuItems.map((item, index) => (
                        <div key={index}>
                            {item.label === 'Edit' && <div className="menu-divider"></div>}
                            <button
                                className={`menu-item ${item.variant === 'danger' ? 'text-red' : ''} ${item.disabled ? 'disabled-item' : ''}`}
                                disabled={item.disabled}
                                onClick={() => {
                                    if (item.disabled) return;
                                    item.onClick();
                                    setIsOpen(false);
                                }}
                            >
                                <span className="menu-icon">{item.icon}</span>
                                <span className="menu-label">{item.label}</span>
                                {item.badge && <span className="menu-badge">{item.badge}</span>}
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

const Exams = () => {
    const navigate = useNavigate();
    const [exams, setExams] = useState([]);
    const [loading, setLoading] = useState(true);
    const [previewModal, setPreviewModal] = useState({ isOpen: false, exam: null, questions: [] });
    const [confirmModal, setConfirmModal] = useState({
        isOpen: false,
        title: '',
        message: '',
        onConfirm: () => { },
        type: 'danger'
    });
    const [selectedExams, setSelectedExams] = useState([]);
    const [isTopMenuOpen, setIsTopMenuOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [showSearchBar, setShowSearchBar] = useState(false);
    const topMenuRef = useRef(null);
    const [currentPage, setCurrentPage] = useState(1);
    const pageSize = 10;

    // Reset pagination when search changes
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (topMenuRef.current && !topMenuRef.current.contains(event.target)) {
                setIsTopMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        fetchExams();
    }, []);

    const fetchExams = async () => {
        try {
            const response = await api.get('/exams/?page_size=1000', {
                params: { _t: new Date().getTime() }
            });
            const data = response.data.results || response.data;
            setExams(data);
        } catch (error) {
            toast.error("Failed to load assessments list");
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = (id) => {
        setConfirmModal({
            isOpen: true,
            title: 'Delete Assessment',
            message: 'Are you sure you want to delete this assessment? This action cannot be undone.',
            type: 'danger',
            confirmText: 'Delete Now',
            onConfirm: async () => {
                try {
                    await api.delete(`/exams/${id}/`);
                    toast.success("Assessment deleted successfully");
                    setSelectedExams(prev => prev.filter(examId => examId !== id));
                    fetchExams();
                } catch (error) {
                    toast.error("Failed to delete exam");
                }
            }
        });
    };

    const handleBulkDelete = () => {
        if (selectedExams.length === 0) return;

        setConfirmModal({
            isOpen: true,
            title: 'Delete Selected Exams',
            message: `Are you sure you want to delete ${selectedExams.length} selected exam(s)? This action cannot be undone.`,
            type: 'danger',
            confirmText: 'Delete All',
            onConfirm: async () => {
                try {
                    await Promise.all(selectedExams.map(id => api.delete(`/exams/${id}/`)));
                    toast.success(`${selectedExams.length} assessments deleted successfully`);
                    setSelectedExams([]);
                    fetchExams();
                } catch (error) {
                    toast.error("Failed to delete some exams");
                }
            }
        });
    };

    const handleSelectAll = (e) => {
        if (e.target.checked) {
            setSelectedExams(filteredExams.map(exam => exam.id));
        } else {
            setSelectedExams([]);
        }
    };

    const handleSelectRow = (id) => {
        setSelectedExams(prev =>
            prev.includes(id) ? prev.filter(examId => examId !== id) : [...prev, id]
        );
    };



    const handleExamPreview = async (exam) => {
        try {
            const response = await api.get(`/exams/${exam.id}/questions/?page_size=1000`, {
                params: { _t: new Date().getTime() }
            });
            const qData = response.data.results || response.data;
            setPreviewModal({
                isOpen: true,
                exam: exam,
                questions: Array.isArray(qData) ? qData : []
            });
        } catch (error) {
            toast.error("Failed to load assessment questions");
        }
    };

    const handleEndExam = (exam) => {
        const isActivating = !exam.is_active;
        setConfirmModal({
            isOpen: true,
            title: isActivating ? 'Activate Assessment' : 'End Assessment',
            message: isActivating
                ? 'Are you sure you want to activate this assessment? Candidates will be able to take it again.'
                : 'Are you sure you want to end this assessment? Candidates will no longer be able to take it.',
            type: isActivating ? 'info' : 'warning',
            confirmText: isActivating ? 'Activate Now' : 'End Assessment',
            onConfirm: async () => {
                try {
                    await api.patch(`/exams/${exam.id}/`, { is_active: isActivating });
                    toast.success(isActivating ? "Assessment activated successfully" : "Assessment ended successfully");
                    fetchExams();
                } catch (error) {
                    toast.error(isActivating ? "Failed to activate assessment" : "Failed to end assessment");
                }
            }
        });
    };

    const handleExamPrint = (exam) => {
        navigate(`/admin/exams/print/${exam.id}`);
    };

    const handleSort = (type) => {
        let sortedExams = [...exams];
        switch (type) {
            case 'name_asc':
                sortedExams.sort((a, b) => a.title.localeCompare(b.title));
                break;
            case 'name_desc':
                sortedExams.sort((a, b) => b.title.localeCompare(a.title));
                break;
            case 'duration_asc':
                sortedExams.sort((a, b) => a.duration_minutes - b.duration_minutes);
                break;
            case 'duration_desc':
                sortedExams.sort((a, b) => b.duration_minutes - a.duration_minutes);
                break;
            case 'questions_asc':
                sortedExams.sort((a, b) => a.question_count - b.question_count);
                break;
            case 'questions_desc':
                sortedExams.sort((a, b) => b.question_count - a.question_count);
                break;
            case 'reset':
                fetchExams();
                return;
            default:
                break;
        }
        setExams(sortedExams);
        setIsTopMenuOpen(false);
    };

    const filteredExams = exams.filter(exam =>
        exam.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        exam.exam_code?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const paginatedExams = filteredExams.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    const handleCopyLink = (examCode) => {
        const link = `${window.location.origin}/candidate/quiz/${examCode}`;
        navigator.clipboard.writeText(link);
        toast.success("Assessment link copied to clipboard!");
    };

    return (
        <div className="exams-container">
            <div className="toolbar no-print">
                <div className="toolbar-actions" style={{ marginLeft: 'auto' }}>
                    {showSearchBar && (
                        <div className="toolbar-search-container">
                            <Search size={16} />
                            <input
                                type="text"
                                placeholder="Search assessments..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                autoFocus
                            />
                            <XCircle size={14} className="clear-search" onClick={() => setShowSearchBar(false)} />
                        </div>
                    )}
                    {selectedExams.length > 0 && (
                        <button onClick={handleBulkDelete} className="btn-danger-outline" style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px' }}>
                            <Trash2 size={16} />
                            Delete ({selectedExams.length})
                        </button>
                    )}
                    <button onClick={() => navigate('/admin/exams/create')} className="btn-primary">
                        <Plus size={16} strokeWidth={3} />
                        Create
                    </button>
                    <div className="top-action-menu-container" ref={topMenuRef}>
                        <button
                            className={`action-settings-btn ${isTopMenuOpen ? 'active' : ''}`}
                            onClick={() => setIsTopMenuOpen(!isTopMenuOpen)}
                        >
                            <Settings size={18} />
                            <ChevronDown size={14} />
                        </button>

                        {isTopMenuOpen && (
                            <div className="exam-action-dropdown top-dropdown">
                                <button className="menu-item" onClick={() => { setShowSearchBar(true); setIsTopMenuOpen(false); }}>
                                    <span className="menu-icon"><Search size={16} /></span>
                                    <span className="menu-label">Search</span>
                                </button>
                                <button className="menu-item" onClick={() => window.print()}>
                                    <span className="menu-icon"><Printer size={16} /></span>
                                    <span className="menu-label">Print</span>
                                </button>
                                <div className="menu-divider"></div>
                                <button className="menu-item" onClick={() => handleSort('name_asc')}>
                                    <span className="menu-icon"><ArrowUpAz size={16} /></span>
                                    <span className="menu-label">Sort by Name (A to Z)</span>
                                </button>
                                <button className="menu-item" onClick={() => handleSort('name_desc')}>
                                    <span className="menu-icon"><ArrowDownZa size={16} /></span>
                                    <span className="menu-label">Sort by Name (Z to A)</span>
                                </button>
                                <button className="menu-item" onClick={() => handleSort('duration_asc')}>
                                    <span className="menu-icon"><ArrowUp01 size={16} /></span>
                                    <span className="menu-label">Sort by Duration (A to Z)</span>
                                </button>
                                <button className="menu-item" onClick={() => handleSort('duration_desc')}>
                                    <span className="menu-icon"><ArrowDown10 size={16} /></span>
                                    <span className="menu-label">Sort by Duration (Z to A)</span>
                                </button>
                                <button className="menu-item" onClick={() => handleSort('questions_asc')}>
                                    <span className="menu-icon"><ArrowUp10 size={16} /></span>
                                    <span className="menu-label">Sort by Questions (0 to 100)</span>
                                </button>
                                <button className="menu-item" onClick={() => handleSort('questions_desc')}>
                                    <span className="menu-icon"><ArrowDown01 size={16} /></span>
                                    <span className="menu-label">Sort by Questions (100 to 0)</span>
                                </button>
                                <div className="menu-divider"></div>
                                <button className="menu-item" onClick={() => handleSort('reset')}>
                                    <span className="menu-icon"><RotateCcw size={16} /></span>
                                    <span className="menu-label">Reset Sorting</span>
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="table-responsive">
                <table className="custom-table">
                    <thead>
                        <tr>
                            <th style={{ width: '40px' }}>
                                <label className="custom-checkbox">
                                    <input
                                        type="checkbox"
                                        onChange={handleSelectAll}
                                        checked={filteredExams.length > 0 && selectedExams.length === filteredExams.length}
                                    />
                                    <span className="checkmark"></span>
                                </label>
                            </th>
                            <th>Assessment Name</th>
                            <th>Code</th>
                            <th>Link</th>
                            <th>Duration</th>
                            <th>Questions</th>
                            <th>Availability</th>
                            <th>Status</th>
                            <th>Created On</th>
                            <th style={{ textAlign: 'center', width: '80px' }}>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {paginatedExams.map((exam) => (
                            <tr key={exam.id} className={selectedExams.includes(exam.id) ? 'selected-row' : ''}>
                                <td>
                                    <label className="custom-checkbox">
                                        <input
                                            type="checkbox"
                                            checked={selectedExams.includes(exam.id)}
                                            onChange={() => handleSelectRow(exam.id)}
                                        />
                                        <span className="checkmark"></span>
                                    </label>
                                </td>
                                <td data-label="Exam Name">
                                    <span className="exam-title-link">{exam.title}</span>
                                </td>
                                <td data-label="Code"><span className="exam-code-badge">{exam.exam_code}</span></td>
                                <td data-label="Link">
                                    <button
                                        className="action-icon-btn"
                                        onClick={() => handleCopyLink(exam.exam_code)}
                                        title="Copy Assessment Link"
                                        style={{ color: '#6366f1', display: 'flex', alignItems: 'center', gap: '5px', background: 'none', border: 'none', cursor: 'pointer' }}
                                    >
                                        <LinkIcon size={16} />
                                        <span style={{ fontSize: '12px', fontWeight: 500 }}>Copy</span>
                                    </button>
                                </td>
                                <td data-label="Duration">{exam.duration_minutes} min</td>
                                <td data-label="Questions">{exam.question_count}</td>
                                <td data-label="Availability">
                                    {exam.exam_availability === 'always' ? (
                                        <span className="availability-badge always">Always Available</span>
                                    ) : (
                                        <div className="availability-cell">
                                            <span className="availability-date">Start: {format(new Date(exam.start_date), 'MMM d, p')}</span>
                                            <span className="availability-date">End: {format(new Date(exam.end_date), 'MMM d, p')}</span>
                                        </div>
                                    )}
                                </td>
                                <td data-label="Status">
                                    <span className={`status-indicator ${exam.is_active ? 'status-active' : 'status-inactive'}`}></span>
                                    {exam.is_active ? 'Active' : 'Inactive'}
                                </td>
                                <td data-label="Created"> {format(new Date(exam.created_at), 'MMM d, yyyy')}</td>
                                <td data-label="Actions" style={{ textAlign: 'center' }}>
                                    <RowActionMenu
                                        exam={exam}
                                        onDelete={handleDelete}
                                        onPreview={handleExamPreview}
                                        onPrint={handleExamPrint}
                                        onEnd={handleEndExam}
                                    />
                                </td>
                            </tr>
                        ))}
                        {filteredExams.length === 0 && !loading && (
                            <tr>
                                <td colSpan="8" className="text-center py-12 text-gray-500">
                                    <div className="flex flex-col items-center">
                                        <div className="bg-gray-100 p-4 rounded-full mb-3">
                                            <FileText size={32} className="text-gray-400" />
                                        </div>
                                        <p>No assessments available. <span className="text-blue-500 cursor-pointer font-medium" onClick={() => navigate('/admin/exams/create')}>Create your first assessment</span></p>
                                    </div>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <Pagination
                currentPage={currentPage}
                totalCount={filteredExams.length}
                pageSize={pageSize}
                onPageChange={page => setCurrentPage(page)}
            />



            {/* High Fidelity Preview Modal */}
            {
                previewModal.isOpen && (
                    <ExamPreview
                        exam={previewModal.exam}
                        questions={previewModal.questions}
                        onClose={() => setPreviewModal({ ...previewModal, isOpen: false })}
                    />
                )
            }

            {/* Special Print View (visible only during print) */}
            <div className="print-only-layout print-only">
                <div className="print-header">
                    <div className="print-date">{format(new Date(), 'M/d/yy, h:mm a')}</div>
                    <div className="print-portal-name">assessement-portal</div>
                </div>
                <h1 className="print-title">Question Bank - Mediamatic Studio</h1>
                <table className="print-table">
                    <thead>
                        <tr>
                            <th>SECTION</th>
                            <th>QUESTION TEXT</th>
                            <th>CORRECT ANSWER</th>
                            <th>DIFFICULTY</th>
                        </tr>
                    </thead>
                    <tbody>
                        {previewModal.questions.map((q, idx) => (
                            <tr key={idx}>
                                <td>{q.section_name || 'Default'}</td>
                                <td>{stripHtml(q.question_text)}</td>
                                <td style={{ fontWeight: '700' }}>{stripHtml(q.correct_answer || q.options?.find(o => o.is_correct)?.option_text || 'N/A')}</td>
                                <td>
                                    <span className={`difficulty-${q.difficulty || 'easy'}`}>
                                        {q.difficulty ? (q.difficulty.charAt(0).toUpperCase() + q.difficulty.slice(1)) : 'Easy'}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <ConfirmModal
                isOpen={confirmModal.isOpen}
                onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })}
                onConfirm={confirmModal.onConfirm}
                title={confirmModal.title}
                message={confirmModal.message}
                type={confirmModal.type}
                confirmText={confirmModal.confirmText}
            />
        </div >
    );
};

export default Exams;
