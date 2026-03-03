
import { X, Check, Mail, MessageSquare, Plus, List, Edit, Printer, Database, Eye, Link as LinkIcon } from 'lucide-react';
import { toast } from 'react-toastify';
import './ExamSummary.css';

const ExamSummary = ({ exam, onClose, onNavigate }) => {
    // Utility for duration
    const formatDuration = (mins) => {
        const h = Math.floor(mins / 60);
        const m = mins % 60;
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} (hh:mm)`;
    };

    const handleCopyLink = () => {
        const link = `${window.location.origin}/candidate/quiz/${exam.exam_code}`;
        navigator.clipboard.writeText(link);
        toast.info("Exam link copied to clipboard: " + link, {
            position: "bottom-center",
            autoClose: 3000
        });
    };

    return (
        <div className="summary-modal-overlay">
            <div className="summary-modal">
                <button className="summary-close-btn" onClick={onClose}><X size={24} /></button>

                <header className="summary-header">
                    <div className="check-circle">
                        <Check size={36} />
                    </div>
                    <h1 className="summary-title">Exam Summary</h1>
                    <p className="summary-subtitle">{exam.title} [{exam.exam_code || 'SUBJECT'}]</p>
                </header>



                <div className="summary-info-list">
                    <div className="info-row">
                        <div className="info-label-group">
                            <div className="triangle-bullet"></div>
                            <span className="info-label">Exam Type</span>
                        </div>
                        <span className="info-value">{exam.assignment_type === 'groups' ? 'Group based exam' : 'Individual based exam'}</span>
                    </div>

                    <div className="info-row">
                        <div className="info-label-group">
                            <div className="triangle-bullet"></div>
                            <span className="info-label">Duration</span>
                        </div>
                        <span className="info-value">{formatDuration(exam.duration_minutes)}</span>
                    </div>

                    <div className="info-row">
                        <div className="info-label-group">
                            <div className="triangle-bullet"></div>
                            <span className="info-label">Show Result in</span>
                        </div>
                        <span className="info-value">
                            {exam.show_result_in === 'percentage' ? `Percentage (${exam.result_decimal_places || 0} Decimal)` : 'Score'}
                        </span>
                    </div>

                    <div className="info-row">
                        <div className="info-label-group">
                            <div className="triangle-bullet"></div>
                            <span className="info-label">Exam Availability</span>
                        </div>
                        <span className="info-value">{exam.exam_availability === 'always' ? 'Always available' : 'Scheduled'}</span>
                    </div>

                    <div className="info-row">
                        <div className="info-label-group">
                            <div className="triangle-bullet"></div>
                            <span className="info-label">Exam Availability Countdown</span>
                        </div>
                        <span className="info-value">{exam.display_countdown ? 'Yes' : 'No'}</span>
                    </div>

                    <div className="info-row">
                        <div className="info-label-group">
                            <div className="triangle-bullet"></div>
                            <span className="info-label">Display Results</span>
                        </div>
                        <span className="info-value">
                            {exam.result_type === 'pass_fail' ? 'Show Pass/Fail' : 'Show score only'}
                        </span>
                    </div>

                    <div className="info-row">
                        <div className="info-label-group">
                            <div className="triangle-bullet"></div>
                            <span className="info-label">Sections</span>
                        </div>
                        <div className="info-value">
                            {exam.exam_sections && exam.exam_sections.length > 0 ? (
                                <div className="summary-sections-list">
                                    {exam.exam_sections.map((s, idx) => (
                                        <div key={idx} className="summary-section-item">
                                            <span>{s.section_name}</span>
                                            <span className="section-count">{s.question_count}</span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="summary-section-item">
                                    <span>General</span>
                                    <span className="section-count">{exam.question_count}</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="summary-meta-row">
                    <div className="total-questions-badge">Total Questions {exam.question_count}</div>
                </div>

                <div className="summary-actions-grid">
                    <button className="btn-grid-action" onClick={() => onNavigate('create')}><Plus size={18} /> Add New Exam</button>
                    <button className="btn-grid-action" onClick={onClose}><List size={18} /> Exam List</button>
                    <button className="btn-grid-action" onClick={() => onNavigate(`edit/${exam.id}`)}><Edit size={18} /> Edit Exam</button>
                    <button className="btn-grid-action" onClick={() => onNavigate(`print/${exam.id}`)}><Printer size={18} /> Print Exam</button>
                    <button className="btn-grid-action" onClick={handleCopyLink}><LinkIcon size={18} /> Exam Link</button>
                    <button className="btn-grid-action" onClick={() => onNavigate('preview')}><Eye size={18} /> Exam Preview</button>
                </div>
            </div>
        </div>
    );
};

export default ExamSummary;
