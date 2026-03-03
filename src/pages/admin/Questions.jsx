import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import {
    Plus, Edit, Trash2, Settings, Search, Printer,
    SortAsc, SortDesc, RotateCcw, ChevronDown,
    Eye, X, ChevronRight, ChevronLeft, List
} from 'lucide-react';
import { toast } from 'react-toastify';
import ConfirmModal from '../../components/ConfirmModal';
import Pagination from '../../components/Pagination';
import './Exams.css';
import './Questions.css';

const stripHtml = (html) => {
    if (!html) return '';
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return doc.body.textContent || "";
};

const QuestionRow = ({ q, idx, isSelected, onSelect, onPreview, onEdit, onDelete, printWithAnswers }) => (
    <tr key={q.id} className={isSelected ? 'selected-row' : ''}>
        <td className="no-print">
            <label className="custom-checkbox">
                <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={onSelect}
                />
                <span className="checkmark"></span>
            </label>
        </td>
        <td data-label="QID" className="qid-badge-cell">
            <span className="qid-badge">MMSQ{String(q.qid).padStart(3, '0')}</span>
        </td>
        <td data-label="Question" title={stripHtml(q.question_text)} className="question-text-cell">
            {stripHtml(q.question_text).length > 60 ? stripHtml(q.question_text).substring(0, 60) + '...' : stripHtml(q.question_text)}
        </td>
        {printWithAnswers && (
            <td data-label="Answer" className="print-only" style={{ color: '#059669', fontWeight: '500' }}>
                {stripHtml(q.correct_answer)}
            </td>
        )}
        <td data-label="Difficulty" className="no-print">
            <span className={`difficulty-badge difficulty-${q.difficulty || 'easy'}`}>
                {(q.difficulty || 'easy').charAt(0).toUpperCase() + (q.difficulty || 'easy').slice(1)}
            </span>
        </td>
        <td data-label="Actions" className="no-print action-cell">
            <div className="action-buttons-group">
                <button
                    onClick={onPreview}
                    className="action-icon-btn-styled"
                    title="Preview"
                >
                    <Eye size={16} />
                </button>
                <button
                    onClick={onEdit}
                    className="action-icon-btn-styled"
                    title="Edit"
                >
                    <Edit size={16} />
                </button>
                <button
                    onClick={onDelete}
                    className="action-icon-btn-styled danger"
                    title="Delete"
                >
                    <Trash2 size={16} />
                </button>
            </div>
        </td>
    </tr>
);

const Questions = () => {
    const navigate = useNavigate();
    const dropdownRef = useRef(null);
    const [questions, setQuestions] = useState([]);
    const [sections, setSections] = useState([]);
    const [selectedSection, setSelectedSection] = useState('');
    const [loading, setLoading] = useState(true);
    const [selectedQuestions, setSelectedQuestions] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [showSearch, setShowSearch] = useState(false);
    const [exams, setExams] = useState([]);
    const [selectedExamId, setSelectedExamId] = useState('');
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [sortConfig, setSortConfig] = useState(null);
    const [viewMode, setViewMode] = useState('flat'); // Default to flat
    const [currentPage, setCurrentPage] = useState(1);
    const pageSize = 10;

    // Preview State
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [currentPreviewIdx, setCurrentPreviewIdx] = useState(0);
    const [previewData, setPreviewData] = useState(null);
    const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
    const [printWithAnswers, setPrintWithAnswers] = useState(false);
    const [confirmModal, setConfirmModal] = useState({
        isOpen: false,
        title: '',
        message: '',
        onConfirm: () => { },
        type: 'danger',
        confirmText: 'Proceed'
    });

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        fetchSections();
        fetchExams();
    }, []);

    useEffect(() => {
        fetchQuestions();
    }, [selectedSection]);

    // Reset pagination when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedSection, sortConfig]);

    const fetchSections = async () => {
        try {
            const response = await api.get('/questions/sections/', {
                params: { _t: new Date().getTime() }
            });
            setSections(response.data.results || response.data);
        } catch (error) {
            console.error("Failed to load sections", error);
        }
    };

    const fetchExams = async () => {
        try {
            const response = await api.get('/exams/', {
                params: { _t: new Date().getTime() }
            });
            setExams(response.data.results || response.data);
        } catch (error) {
            console.error("Failed to load exams", error);
        }
    };

    const fetchQuestions = async () => {
        setLoading(true);
        try {
            let url = '/questions/?page_size=1000';
            if (selectedSection) {
                url += `&section=${selectedSection}`;
            }
            const response = await api.get(url, {
                params: { _t: new Date().getTime() }
            });
            const data = response.data.results || response.data;
            setQuestions(data);
        } catch (error) {
            toast.error("Failed to load questions list");
        } finally {
            setLoading(false);
        }
    };

    const handleSort = (direction) => {
        setSortConfig({ key: 'text', direction });
        setIsDropdownOpen(false);
    };

    const handleResetSort = () => {
        setSortConfig(null);
        setIsDropdownOpen(false);
    };

    const handlePrint = () => {
        setIsPrintModalOpen(true);
        setIsDropdownOpen(false);
    };

    const executePrint = (withAnswers) => {
        setPrintWithAnswers(withAnswers);
        setIsPrintModalOpen(false);
        // Small delay to let React update the DOM before print
        setTimeout(() => {
            window.print();
        }, 300);
    };

    const toggleSearch = () => {
        setShowSearch(!showSearch);
        setIsDropdownOpen(false);
    };

    const filteredAndSortedQuestions = useMemo(() => {
        let result = [...questions];
        if (searchTerm) {
            result = result.filter(q =>
                stripHtml(q.question_text).toLowerCase().includes(searchTerm.toLowerCase()) ||
                q.section_name?.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }
        if (sortConfig) {
            result.sort((a, b) => {
                const textA = stripHtml(a.question_text).toLowerCase();
                const textB = stripHtml(b.question_text).toLowerCase();
                return sortConfig.direction === 'asc'
                    ? textA.localeCompare(textB)
                    : textB.localeCompare(textA);
            });
        }
        return result;
    }, [questions, searchTerm, sortConfig]);

    const paginatedQuestions = useMemo(() => {
        const firstPageIndex = (currentPage - 1) * pageSize;
        const lastPageIndex = firstPageIndex + pageSize;
        return filteredAndSortedQuestions.slice(firstPageIndex, lastPageIndex);
    }, [currentPage, filteredAndSortedQuestions]);

    const groupedQuestions = useMemo(() => {
        if (viewMode !== 'section-wise') return [];

        const groups = {};
        filteredAndSortedQuestions.forEach(q => {
            const secName = q.section_name || 'Default';
            if (!groups[secName]) groups[secName] = [];
            groups[secName].push(q);
        });

        return Object.entries(groups).sort((a, b) => a[0].localeCompare(b[0]));
    }, [filteredAndSortedQuestions, viewMode]);

    const [showAnswer, setShowAnswer] = useState(false);

    const handlePreview = async (index) => {
        const question = filteredAndSortedQuestions[index];
        if (!question) return;

        setLoading(true);
        try {
            const response = await api.get(`/questions/${question.id}/`);
            setPreviewData(response.data);
            setCurrentPreviewIdx(index);
            setIsPreviewOpen(true);
            setShowAnswer(false); // Reset answer visibility on new preview
        } catch (error) {
            toast.error("Failed to load question details");
        } finally {
            setLoading(false);
        }
    };

    const handleNextPreview = () => {
        const nextIdx = currentPreviewIdx + 1;
        if (nextIdx < filteredAndSortedQuestions.length) {
            handlePreview(nextIdx);
        } else {
            toast.info("You have reached the end of the questions.");
            setIsPreviewOpen(false);
        }
    };

    const handlePrevPreview = () => {
        const prevIdx = currentPreviewIdx - 1;
        if (prevIdx >= 0) {
            handlePreview(prevIdx);
        } else {
            toast.info("This is the first question.");
        }
    };

    const closePreview = () => {
        setIsPreviewOpen(false);
        setPreviewData(null);
        setShowAnswer(false);
    };

    const handleDelete = (id) => {
        setConfirmModal({
            isOpen: true,
            title: 'Delete Question',
            message: 'Are you sure you want to delete this question? This action cannot be undone.',
            type: 'danger',
            confirmText: 'Delete Now',
            onConfirm: async () => {
                try {
                    await api.delete(`/questions/${id}/`);
                    toast.success("Question deleted successfully");
                    fetchQuestions();
                    setSelectedQuestions(prev => prev.filter(itemId => itemId !== id));
                } catch (error) {
                    toast.error("Failed to delete question");
                }
            }
        });
    };

    const handleSelectAll = (e) => {
        const pageIds = paginatedQuestions.map(q => q.id);
        if (e.target.checked) {
            setSelectedQuestions(prev => {
                const newSelection = [...prev];
                pageIds.forEach(id => {
                    if (!newSelection.includes(id)) {
                        newSelection.push(id);
                    }
                });
                return newSelection;
            });
        } else {
            setSelectedQuestions(prev => prev.filter(id => !pageIds.includes(id)));
        }
    };

    const handleSelectQuestion = (id) => {
        setSelectedQuestions(prev =>
            prev.includes(id) ? prev.filter(itemId => itemId !== id) : [...prev, id]
        );
    };

    const handleAddToExam = async () => {
        if (!selectedExamId) {
            toast.warning("Please select an exam first");
            return;
        }

        try {
            await api.post(`/exams/${selectedExamId}/assign-questions/`, {
                question_ids: selectedQuestions
            });
            toast.success(`Successfully added ${selectedQuestions.length} questions to the assessment`);
            setSelectedQuestions([]);
            setSelectedExamId('');
        } catch (error) {
            toast.error("Failed to add questions to assessment");
        }
    };

    const handleBulkDelete = () => {
        setConfirmModal({
            isOpen: true,
            title: 'Bulk Delete',
            message: `Are you sure you want to delete ${selectedQuestions.length} selected questions? This action is permanent.`,
            type: 'danger',
            confirmText: 'Delete All',
            onConfirm: async () => {
                try {
                    await Promise.all(selectedQuestions.map(id => api.delete(`/questions/${id}/`)));
                    toast.success(`${selectedQuestions.length} questions deleted successfully`);
                    setSelectedQuestions([]);
                    fetchQuestions();
                } catch (error) {
                    toast.error("Failed to delete some questions");
                    fetchQuestions();
                }
            }
        });
    };

    return (
        <div className="exams-container">
            <div className="toolbar no-print">
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginRight: 'auto' }}>
                    <select
                        className="dropdown-select"
                        style={{ width: '200px', height: '38px', padding: '0 10px' }}
                        value={selectedSection}
                        onChange={(e) => setSelectedSection(e.target.value)}
                    >
                        <option value="">All Sections</option>
                        {sections.map(s => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                    </select>

                    {showSearch && (
                        <div className="search-input-container">
                            <Search size={16} className="search-icon-inside" />
                            <input
                                type="text"
                                placeholder="Search questions..."
                                className="toolbar-search-input"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                autoFocus
                            />
                        </div>
                    )}

                    {selectedQuestions.length > 0 && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginLeft: '1rem' }}>
                            <select
                                className="dropdown-select"
                                style={{ width: '200px', height: '38px', padding: '0 10px' }}
                                value={selectedExamId}
                                onChange={(e) => setSelectedExamId(e.target.value)}
                            >
                                <option value="">Select Assessment...</option>
                                {exams.map(exam => (
                                    <option key={exam.id} value={exam.id}>{exam.title}</option>
                                ))}
                            </select>
                            <button
                                onClick={handleAddToExam}
                                className="btn-primary"
                                style={{ height: '38px', padding: '0 15px', whiteSpace: 'nowrap' }}
                            >
                                Add to Assessment
                            </button>
                        </div>
                    )}
                </div>
                <div className="toolbar-actions">
                    {selectedQuestions.length > 0 && (
                        <button onClick={handleBulkDelete} className="btn-danger-outline bulk-delete-btn">
                            <Trash2 size={16} />
                            Delete ({selectedQuestions.length})
                        </button>
                    )}
                    <button onClick={() => navigate('/admin/questions/create')} className="btn-primary">
                        <Plus size={16} />
                        Create
                    </button>

                    <div className="settings-dropdown-container" ref={dropdownRef}>
                        <button
                            className={`settings-toggle-btn ${isDropdownOpen ? 'active' : ''}`}
                            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                        >
                            <Settings size={18} />
                            <ChevronDown size={14} />
                        </button>

                        {isDropdownOpen && (
                            <div className="settings-menu">
                                <button className="menu-item" onClick={toggleSearch}>
                                    <Search size={16} />
                                    <span>Search</span>
                                </button>
                                <button className="menu-item" onClick={handlePrint}>
                                    <Printer size={16} />
                                    <span>Print</span>
                                </button>
                                <div className="menu-divider"></div>
                                <button className="menu-item" onClick={() => handleSort('asc')}>
                                    <SortAsc size={16} />
                                    <span>Sort (A to Z)</span>
                                </button>
                                <button className="menu-item" onClick={() => handleSort('desc')}>
                                    <SortDesc size={16} />
                                    <span>Sort (Z to A)</span>
                                </button>
                                <button className="menu-item" onClick={handleResetSort}>
                                    <RotateCcw size={16} />
                                    <span>Reset Sorting</span>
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
                            <th className="no-print" style={{ width: '40px' }}>
                                <label className="custom-checkbox">
                                    <input
                                        type="checkbox"
                                        onChange={handleSelectAll}
                                        checked={paginatedQuestions.length > 0 && paginatedQuestions.every(q => selectedQuestions.includes(q.id))}
                                    />
                                    <span className="checkmark"></span>
                                </label>
                            </th>
                            <th>QID</th>
                            <th>Question Text</th>
                            {printWithAnswers && <th className="print-only">Correct Answer</th>}
                            <th data-label="Difficulty" className="no-print">Difficulty</th>
                            <th className="no-print" style={{ textAlign: 'center', width: '120px' }}>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {paginatedQuestions.map((q, idx) => {
                            const globalIndex = (currentPage - 1) * pageSize + idx;
                            return (
                                <QuestionRow
                                    key={q.id}
                                    q={q}
                                    idx={globalIndex}
                                    isSelected={selectedQuestions.includes(q.id)}
                                    onSelect={() => handleSelectQuestion(q.id)}
                                    onPreview={() => handlePreview(globalIndex)}
                                    onEdit={() => navigate(`/admin/questions/edit/${q.id}`)}
                                    onDelete={() => handleDelete(q.id)}
                                    printWithAnswers={printWithAnswers}
                                />
                            );
                        })}
                        {filteredAndSortedQuestions.length === 0 && !loading && (
                            <tr>
                                <td colSpan="5" className="text-center py-12 text-gray-500">
                                    {searchTerm ? "No questions match your search." : "No questions found. Add your first question."}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <Pagination
                currentPage={currentPage}
                totalCount={filteredAndSortedQuestions.length}
                pageSize={pageSize}
                onPageChange={page => setCurrentPage(page)}
            />

            {/* Preview Modal */}
            {isPreviewOpen && previewData && (
                <div className="preview-modal-overlay">
                    <div className="preview-modal-content">
                        <div className="preview-modal-header">
                            <span className="question-id">QID: MMSQ{String(previewData.qid).padStart(3, '0')}</span>
                            <div className="header-actions">
                                <button
                                    className={`preview-action-btn ${showAnswer ? 'active' : ''}`}
                                    onClick={() => setShowAnswer(!showAnswer)}
                                    style={{ backgroundColor: showAnswer ? '#10b981' : 'white', color: showAnswer ? 'white' : '#475569', border: showAnswer ? 'none' : '1px solid #e2e8f0' }}
                                >
                                    {showAnswer ? 'Hide Answer' : 'Show Answer'}
                                </button>
                                <button
                                    className="preview-action-btn edit"
                                    onClick={() => navigate(`/admin/questions/edit/${previewData.id}`)}
                                >
                                    Edit
                                </button>
                                <button
                                    className="preview-action-btn next"
                                    onClick={handlePrevPreview}
                                    disabled={currentPreviewIdx === 0}
                                    style={{ opacity: currentPreviewIdx === 0 ? 0.5 : 1, backgroundColor: '#64748b' }}
                                >
                                    <ChevronLeft size={16} />
                                    Prev
                                </button>
                                <button className="preview-action-btn next" onClick={handleNextPreview}>
                                    Next
                                    <ChevronRight size={16} />
                                </button>
                                <button className="preview-close-btn" onClick={closePreview}>
                                    <X size={20} />
                                </button>
                            </div>
                        </div>

                        <div className="preview-metadata-grid">
                            <div className="metadata-item">
                                <span className="label">Difficulty Level:</span>
                                <span className={`value difficulty-${previewData.difficulty}`}>
                                    {previewData.difficulty?.charAt(0).toUpperCase() + previewData.difficulty?.slice(1)}
                                </span>
                            </div>
                            <div className="metadata-item">
                                <span className="label">Marks:</span>
                                <span className="value">{previewData.marks || 1}</span>
                            </div>
                            <div className="metadata-item">
                                <span className="label">Negative Marks:</span>
                                <span className="value">{previewData.negative_marks || 0}%</span>
                            </div>
                            <div className="metadata-item">
                                <span className="label">Section:</span>
                                <span className="value">{previewData.section_name || 'General'}</span>
                            </div>
                        </div>

                        <div className="preview-question-body">
                            <div className="question-text" dangerouslySetInnerHTML={{ __html: previewData.question_text }} />

                            <div className="preview-options-list">
                                {/* MCQ / Selection Types */}
                                {['mcq_single', 'mcq_radio', 'mcq_multi', 'mcq_multiple', 'true_false', 'yes_no', 'all_correct'].includes(previewData.question_type) && (
                                    previewData.options?.map((opt, index) => (
                                        <div key={opt.id} className={`preview-option-item ${showAnswer && opt.is_correct ? 'correct' : ''}`}>
                                            <span className="option-label">{String.fromCharCode(65 + index)}.</span>
                                            <div className="option-indicator" style={{ backgroundColor: showAnswer && opt.is_correct ? '#10b981' : 'transparent', borderColor: showAnswer && opt.is_correct ? '#10b981' : '#cbd5e1' }}></div>
                                            <div className="option-text" dangerouslySetInnerHTML={{ __html: opt.option_text }} />
                                            {showAnswer && opt.is_correct && <div className="correct-check">✓</div>}
                                        </div>
                                    ))
                                )}

                                {/* MCQ Dropdown */}
                                {previewData.question_type === 'mcq_dropdown' && (
                                    <div className="preview-dropdown-area">
                                        <select className="dropdown-select" style={{ width: '100%', maxWidth: '400px' }}>
                                            <option value="">Select your answer...</option>
                                            {previewData.options?.map((opt, index) => (
                                                <option key={opt.id} value={opt.id}>
                                                    {String.fromCharCode(65 + index)}. {stripHtml(opt.option_text)}
                                                </option>
                                            ))}
                                        </select>
                                        {showAnswer && (
                                            <div className="preview-answer-revealed" style={{ marginTop: '10px' }}>
                                                <strong>Correct Option:</strong> {stripHtml(previewData.options?.find(o => o.is_correct)?.option_text)}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Fill in the Blank */}
                                {previewData.question_type === 'fill_blank' && (
                                    <div className="preview-text-answer-area">
                                        <div className="preview-input-mock">Candidate types answer here...</div>
                                        {showAnswer && (
                                            <div className="preview-answer-revealed">
                                                <strong>Accepted Answers:</strong> {previewData.options?.[0]?.option_text?.split('|').join(', ')}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Essay */}
                                {previewData.question_type === 'essay' && (
                                    <div className="preview-text-answer-area">
                                        <div className="preview-textarea-mock">Candidate writes essay here...</div>
                                        <div className="info-badge-preview">Manual Grading Required</div>
                                    </div>
                                )}

                                {/* Matching Types */}
                                {['matching', 'drag_match'].includes(previewData.question_type) && (
                                    <div className="preview-matching-grid">
                                        {previewData.options?.map((opt, index) => (
                                            <div key={opt.id} className="preview-matching-row">
                                                <div className="matching-q">{index + 1}. <span dangerouslySetInnerHTML={{ __html: opt.option_text }} /></div>
                                                <div className="matching-arrow">→</div>
                                                <div className="matching-a">
                                                    <div className="preview-select-mock mini">Match...</div>
                                                    {showAnswer && (
                                                        <div className="correct-match-label">{opt.match}</div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {(!previewData.options || previewData.options.length === 0) && !['essay', 'audio_answer'].includes(previewData.question_type) && (
                                    <p className="no-options-warning">No options provided for this question.</p>
                                )}
                            </div>
                        </div>

                        <div className="preview-modal-footer">
                            <span className="footer-timestamp">
                                The Question Created on {new Date(previewData.created_at).toLocaleString()}
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {/* Confirmation Modal */}
            <ConfirmModal
                isOpen={confirmModal.isOpen}
                onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })}
                onConfirm={confirmModal.onConfirm}
                title={confirmModal.title}
                message={confirmModal.message}
                type={confirmModal.type}
                confirmText={confirmModal.confirmText}
            />
            {isPrintModalOpen && (
                <div className="preview-modal-overlay">
                    <div className="confirm-modal-content" style={{ maxWidth: '400px', textAlign: 'center' }}>
                        <div className="confirm-modal-header" style={{ marginBottom: '20px' }}>
                            <h2 style={{ fontSize: '1.25rem', color: '#1e293b' }}>Print Options</h2>
                        </div>
                        <p style={{ color: '#64748b', marginBottom: '25px' }}>Do you want to include the correct answers in the printout?</p>
                        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                            <button
                                className="action-btn cancel"
                                onClick={() => executePrint(false)}
                                style={{ flex: 1, padding: '10px', borderRadius: '8px', cursor: 'pointer', backgroundColor: '#f1f5f9', border: '1px solid #e2e8f0', color: '#475569', fontWeight: '600' }}
                            >
                                Without Answers
                            </button>
                            <button
                                className="action-btn confirm"
                                onClick={() => executePrint(true)}
                                style={{ flex: 1, padding: '10px', borderRadius: '8px', cursor: 'pointer', backgroundColor: 'var(--brand-maroon)', border: 'none', color: 'white', fontWeight: '600' }}
                            >
                                With Answers
                            </button>
                        </div>
                        <button
                            onClick={() => setIsPrintModalOpen(false)}
                            style={{ position: 'absolute', top: '15px', right: '15px', background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }}
                        >
                            <X size={20} />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Questions;
