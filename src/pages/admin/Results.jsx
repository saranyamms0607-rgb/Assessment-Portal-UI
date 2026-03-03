import { useState, useEffect, useRef } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import { Search, Filter, Download, User, Mail, Calendar, CheckCircle, XCircle, Clock, ChevronDown, Trash2, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import Pagination from '../../components/Pagination';
import './Results.css';

const Results = () => {
    const [attempts, setAttempts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [isStatusMenuOpen, setIsStatusMenuOpen] = useState(false);
    const filterRef = useRef(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedAttempt, setSelectedAttempt] = useState(null);
    const [attemptToDelete, setAttemptToDelete] = useState(null);
    const pageSize = 10;

    const [reviewingId, setReviewingId] = useState(null);

    const handleReview = async (attemptId) => {
        setReviewingId(attemptId);
        try {
            const response = await api.get(`/results/attempts/${attemptId}/`);
            setSelectedAttempt(response.data);
        } catch (error) {
            toast.error("Failed to load attempt details");
        } finally {
            setReviewingId(null);
        }
    };

    // Reset pagination when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter]);

    useEffect(() => {
        fetchResults();

        const handleClickOutside = (event) => {
            if (filterRef.current && !filterRef.current.contains(event.target)) {
                setIsStatusMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const fetchResults = async () => {
        try {
            const response = await api.get('/results/attempts/', {
                params: {
                    page_size: 1000,
                    _t: new Date().getTime()
                }
            });
            setAttempts(response.data.results || response.data);
        } catch (error) {
            toast.error("Failed to load results");
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        try {
            await api.delete(`/results/attempts/${id}/`);
            toast.success("Attempt deleted successfully");
            setAttempts(attempts.filter(a => a.id !== id));
            setAttemptToDelete(null);
        } catch (error) {
            toast.error("Failed to delete attempt");
        }
    };

    const filteredAttempts = attempts.filter(a => {
        const name = a.candidate_display_name?.toLowerCase() || '';
        const email = a.candidate_email?.toLowerCase() || '';
        const exam = a.exam_title?.toLowerCase() || '';
        const search = searchTerm.toLowerCase();

        const matchesSearch = name.includes(search) || email.includes(search) || exam.includes(search);

        let matchesStatus = true;
        if (statusFilter === 'pass') matchesStatus = a.passed === true;
        // Match backend logic for 'fail': passed=false and status=completed
        else if (statusFilter === 'fail') matchesStatus = (a.passed === false && (a.status === 'completed' || a.status === 'submitted'));

        return matchesSearch && matchesStatus;
    });

    const paginatedAttempts = filteredAttempts.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    if (loading) return <div className="loading-container">Loading Results...</div>;

    return (
        <div className="results-container">
            <div className="toolbar">

                <div className="toolbar-actions">
                    <div className="filter-group-custom" ref={filterRef}>
                        <button
                            className={`filter-trigger ${isStatusMenuOpen ? 'active' : ''}`}
                            onClick={() => setIsStatusMenuOpen(!isStatusMenuOpen)}
                        >
                            <Filter size={18} className="filter-icon" />
                            <span className="current-filter">
                                {statusFilter === 'all' ? 'All Status' : statusFilter === 'pass' ? 'Pass Only' : 'Fail Only'}
                            </span>
                            <ChevronDown size={14} className={`chevron ${isStatusMenuOpen ? 'rotate' : ''}`} />
                        </button>

                        {isStatusMenuOpen && (
                            <div className="filter-dropdown-menu">
                                <button
                                    className={`filter-menu-item ${statusFilter === 'all' ? 'selected' : ''}`}
                                    onClick={() => { setStatusFilter('all'); setIsStatusMenuOpen(false); }}
                                >
                                    All Status
                                </button>
                                <button
                                    className={`filter-menu-item ${statusFilter === 'pass' ? 'selected' : ''}`}
                                    onClick={() => { setStatusFilter('pass'); setIsStatusMenuOpen(false); }}
                                >
                                    Pass Only
                                </button>
                                <button
                                    className={`filter-menu-item ${statusFilter === 'fail' ? 'selected' : ''}`}
                                    onClick={() => { setStatusFilter('fail'); setIsStatusMenuOpen(false); }}
                                >
                                    Fail Only
                                </button>
                            </div>
                        )}
                    </div>
                    <div className="search-box">
                        <Search size={18} />
                        <input
                            type="text"
                            placeholder="Search by name, email, or exam..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>
            </div>



            <div className="table-responsive">
                <table className="custom-table">
                    <thead>
                        <tr>
                            <th>Candidate Details</th>
                            <th>Assessment Title</th>
                            <th>Date & Time</th>
                            <th>Score</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {paginatedAttempts.map((attempt) => (
                            <tr key={attempt.id}>
                                <td data-label="Candidate">
                                    <div className="candidate-info-cell">
                                        <div className="candidate-avatar">
                                            {attempt.candidate_display_name?.[0]?.toUpperCase()}
                                        </div>
                                        <div className="candidate-meta">
                                            <span className="candidate-name">{attempt.candidate_display_name}</span>
                                            <span className="candidate-email">
                                                <Mail size={12} /> {attempt.candidate_email || 'No email provided'}
                                            </span>
                                            {attempt.candidate_phone && (
                                                <span className="candidate-phone">{attempt.candidate_phone}</span>
                                            )}
                                        </div>
                                    </div>
                                </td>
                                <td data-label="Assessment">
                                    <span className="exam-pill">{attempt.exam_title}</span>
                                </td>
                                <td data-label="Date/Time">
                                    <div className="date-time-cell">
                                        <div className="time-row start">
                                            <span className="time-label">Started:</span>
                                            <span className="time-val">{format(new Date(attempt.start_time), 'HH:mm')}</span>
                                        </div>
                                        {attempt.end_time && (
                                            <div className="time-row end">
                                                <span className="time-label">Ended:</span>
                                                <span className="time-val">{format(new Date(attempt.end_time), 'HH:mm')}</span>
                                            </div>
                                        )}
                                        <div className="date-sub">{format(new Date(attempt.start_time), 'MMM d, yyyy')}</div>
                                    </div>
                                </td>
                                <td data-label="Score">
                                    <div className="score-cell">
                                        <span className={`score-badge ${attempt.passed ? 'pass' : 'fail'}`}>
                                            {(() => {
                                                const score = parseFloat(attempt.total_score) || 0;
                                                const totalMarks = parseFloat(attempt.exam_total_marks) || 100;
                                                const percentage = totalMarks > 0
                                                    ? ((score / totalMarks) * 100).toFixed(2)
                                                    : '0.00';
                                                return `${percentage}%`;
                                            })()}
                                        </span>
                                        <span className="percentage-text">
                                            {parseFloat(attempt.total_score || 0).toFixed(2)} / {parseFloat(attempt.exam_total_marks || 0).toFixed(2)} Marks
                                        </span>
                                        <span className="percentage-text" style={{ fontSize: '0.75rem', opacity: 0.8 }}>
                                            {attempt.correct_answers_count || 0} / {attempt.total_questions || 0} Questions
                                        </span>
                                    </div>
                                </td>
                                <td data-label="Status">
                                    <div className="status-cell">
                                        {attempt.passed ? (
                                            <span className="status-badge pass">
                                                <CheckCircle size={14} /> Pass
                                            </span>
                                        ) : attempt.status === 'completed' || attempt.status === 'submitted' ? (
                                            <span className="status-badge fail">
                                                <XCircle size={14} /> Fail
                                            </span>
                                        ) : (
                                            <span className="status-badge progress">
                                                <Clock size={14} /> In Progress
                                            </span>
                                        )}
                                    </div>
                                </td>
                                <td data-label="Actions">
                                    <div className="action-buttons-cell">
                                        <button
                                            className="btn-review"
                                            onClick={() => handleReview(attempt.id)}
                                            disabled={reviewingId === attempt.id}
                                        >
                                            {reviewingId === attempt.id ? 'Loading...' : 'Review'}
                                        </button>
                                        <button
                                            className="btn-delete-row"
                                            onClick={() => setAttemptToDelete(attempt)}
                                            title="Delete Attempt"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {filteredAttempts.length === 0 && (
                    <div className="empty-results">
                        <p>No results found matching your search.</p>
                    </div>
                )}
            </div>

            <Pagination
                currentPage={currentPage}
                totalCount={filteredAttempts.length}
                pageSize={pageSize}
                onPageChange={page => setCurrentPage(page)}
            />

            {
                selectedAttempt && (
                    <ReviewModal
                        attempt={selectedAttempt}
                        onClose={() => setSelectedAttempt(null)}
                    />
                )
            }

            {
                attemptToDelete && (
                    <div className="modal-overlay">
                        <div className="custom-confirm-modal">
                            <div className="confirm-icon delete-theme">
                                <AlertTriangle size={32} />
                            </div>
                            <h3>Delete Attempt?</h3>
                            <p>
                                Are you sure you want to delete <strong>{attemptToDelete.candidate_display_name}'s</strong> attempt for <strong>{attemptToDelete.exam_title}</strong>?
                                This action cannot be undone.
                            </p>
                            <div className="confirm-actions">
                                <button className="btn-secondary" onClick={() => setAttemptToDelete(null)}>Cancel</button>
                                <button className="btn-danger-confirm" onClick={() => handleDelete(attemptToDelete.id)}>Delete Permanently</button>
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    );
};

import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const ReviewModal = ({ attempt, onClose }) => {
    const reportRef = useRef(null);
    const [isDownloading, setIsDownloading] = useState(false);

    const handleDownloadPDF = async () => {
        if (!reportRef.current) return;
        setIsDownloading(true);

        try {
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            const margin = 10;
            const contentWidth = pdfWidth - (2 * margin);

            let currentY = margin;

            // 1. Capture Header
            const header = reportRef.current.querySelector('.modal-header');
            const headerCanvas = await html2canvas(header, {
                scale: 2,
                useCORS: true,
                onclone: (clonedDoc) => {
                    const downloadBtn = clonedDoc.querySelector('.btn-download-pdf');
                    const closeBtn = clonedDoc.querySelector('.close-x');
                    if (downloadBtn) downloadBtn.style.display = 'none';
                    if (closeBtn) closeBtn.style.display = 'none';
                }
            });
            const headerImg = headerCanvas.toDataURL('image/png');
            const headerHeight = (headerCanvas.height * contentWidth) / headerCanvas.width;

            pdf.addImage(headerImg, 'PNG', margin, currentY, contentWidth, headerHeight);
            currentY += headerHeight + 5;

            // 2. Capture each Answer Item
            const items = reportRef.current.querySelectorAll('.answer-item');

            for (let i = 0; i < items.length; i++) {
                const item = items[i];
                const canvas = await html2canvas(item, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
                const imgData = canvas.toDataURL('image/png');
                const imgHeight = (canvas.height * contentWidth) / canvas.width;

                // Check if it fits on the current page
                if (currentY + imgHeight > pdfHeight - margin) {
                    pdf.addPage();
                    currentY = margin;
                }

                pdf.addImage(imgData, 'PNG', margin, currentY, contentWidth, imgHeight);
                currentY += imgHeight + 5; // Spacing between items
            }

            pdf.save(`${attempt.candidate_display_name}_${attempt.exam_title}_Review.pdf`);
            toast.success("PDF Downloaded successfully");
        } catch (error) {
            console.error("PDF generation failed:", error);
            toast.error("Failed to generate PDF");
        } finally {
            setIsDownloading(false);
        }
    };

    return (
        <div className="modal-overlay">
            <div className="review-modal" ref={reportRef}>
                <div className="modal-header">
                    <div>
                        <h2>Review: {attempt.candidate_display_name}</h2>
                        <div className="review-meta-line">
                            <span className="meta-item">{attempt.exam_title}</span>
                            <span className="meta-sep">|</span>
                            <span className="meta-item">
                                Score: <strong>
                                    {(() => {
                                        const score = parseFloat(attempt.total_score) || 0;
                                        const totalMarks = parseFloat(attempt.exam_total_marks) || 100;
                                        return totalMarks > 0
                                            ? ((score / totalMarks) * 100).toFixed(2) + '%'
                                            : '0.00%';
                                    })()}
                                </strong>
                                <span style={{ marginLeft: '6px', fontSize: '0.9em', color: '#64748b' }}>
                                    ({attempt.answers?.filter(a => a.is_correct).length || 0} / {attempt.total_questions || 0} Questions)
                                </span>
                            </span>
                            {attempt.end_time && (
                                <>
                                    <span className="meta-sep">|</span>
                                    <span className="meta-item">Duration: <strong>{Math.round((new Date(attempt.end_time) - new Date(attempt.start_time)) / 60000)} mins</strong></span>
                                </>
                            )}
                        </div>
                    </div>
                    <div className="header-actions">
                        <button
                            className="btn-download-pdf"
                            onClick={handleDownloadPDF}
                            disabled={isDownloading}
                        >
                            <Download size={18} />
                            {isDownloading ? 'Generating...' : 'Download PDF'}
                        </button>
                        <button className="close-x" onClick={onClose}><XCircle size={24} /></button>
                    </div>
                </div>

                <div className="modal-body" ref={reportRef}>
                    {attempt.answers && attempt.answers.length > 0 ? (
                        <div className="answers-list">
                            {attempt.answers.map((ans, idx) => {
                                const q = ans.question_details;
                                return (
                                    <div key={ans.id} className={`answer-item ${ans.is_correct ? 'correct' : 'incorrect'}`}>
                                        <div className="answer-header">
                                            <span className="q-number">Q{idx + 1}.</span>
                                            <div dangerouslySetInnerHTML={{ __html: q.question_text }} className="q-text" />
                                            <span className={`ans-status ${ans.is_correct ? 'status-correct' : 'status-wrong'}`}>
                                                {ans.is_correct ? 'Correct' : 'Incorrect'} ({q.marks} pts)
                                            </span>
                                        </div>

                                        <div className="options-review">
                                            {/* MCQ / Radio / Dropdown / True-False / Yes-No / All-Correct */}
                                            {['mcq_single', 'mcq_dropdown', 'mcq_multi', 'mcq_multiple', 'true_false', 'yes_no', 'all_correct', 'mcq_radio'].includes(q.question_type) && (
                                                <div className="mcq-review-list">
                                                    {q.options?.map(opt => {
                                                        const isSelected = ans.selected_options.includes(opt.id);
                                                        const isCorrect = opt.is_correct;
                                                        return (
                                                            <div
                                                                key={opt.id}
                                                                className={`opt-review-item ${isSelected ? 'selected' : ''} ${isCorrect ? 'is-correct' : ''}`}
                                                            >
                                                                <div className="opt-marker">
                                                                    {isSelected && <div className="dot"></div>}
                                                                </div>
                                                                <span dangerouslySetInnerHTML={{ __html: opt.option_text }} />
                                                                {isCorrect && <span className="correct-label">(Correct Answer)</span>}
                                                                {isSelected && !isCorrect && <span className="wrong-label">(Candidate Selection)</span>}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}

                                            {/* Fill in the Blank */}
                                            {q.question_type === 'fill_blank' && (
                                                <div className="text-review-area">
                                                    <div className="candidate-answer">
                                                        <strong>Candidate's Answer:</strong> {ans.answer_text || '(Empty)'}
                                                    </div>
                                                    <div className="correct-answer">
                                                        <strong>Correct Answer(s):</strong> {q.options?.[0]?.option_text}
                                                    </div>
                                                </div>
                                            )}

                                            {/* Essay */}
                                            {q.question_type === 'essay' && (
                                                <div className="text-review-area">
                                                    <div className="candidate-answer">
                                                        <strong>Candidate's Essay:</strong>
                                                        <div className="essay-content-box">{ans.answer_text || '(Empty)'}</div>
                                                    </div>
                                                    <div className="grading-control" style={{ marginTop: '15px' }}>
                                                        <span className="info-badge">Manual Grading Required</span>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Matching Types */}
                                            {['matching', 'drag_match'].includes(q.question_type) && (
                                                <div className="matching-review-area">
                                                    {q.options?.map((opt, oIdx) => {
                                                        const candidateMatch = ans.matching_answers?.[opt.id];
                                                        const isCorrectMatch = candidateMatch === opt.match;
                                                        return (
                                                            <div key={opt.id} className={`matching-review-row ${isCorrectMatch ? 'pair-correct' : 'pair-incorrect'}`}>
                                                                <div className="review-pair-prompt">
                                                                    {oIdx + 1}. <span dangerouslySetInnerHTML={{ __html: opt.option_text }} />
                                                                </div>
                                                                <div className="review-pair-connector">→</div>
                                                                <div className="review-pair-result">
                                                                    <div className="candidate-pair">
                                                                        <strong>Selected:</strong> {candidateMatch || '(Nothing)'}
                                                                    </div>
                                                                    {!isCorrectMatch && (
                                                                        <div className="correct-pair">
                                                                            <strong>Correct:</strong> {opt.match}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>

                                        {q.explanation && (
                                            <div className="explanation-box">
                                                <strong>Explanation:</strong>
                                                <div dangerouslySetInnerHTML={{ __html: q.explanation }} />
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="no-answers">No answer data available for this attempt.</div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Results;
