
import { useState, useEffect, useRef } from 'react';
import {
    Clock, X, Flag, Eraser,
    ChevronLeft, ChevronRight, MessageSquare, Calculator,
    HelpCircle
} from 'lucide-react';
import './ExamPreview.css';

const ExamPreview = ({ exam, questions, onClose }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [answers, setAnswers] = useState({});
    const [timeLeft, setTimeLeft] = useState(exam.duration_minutes * 60);
    const isJumpingRef = useRef(false);

    // Mock timer
    useEffect(() => {
        const timer = setInterval(() => {
            setTimeLeft(prev => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    const formatTime = (seconds) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    const stripHtml = (html) => {
        if (!html) return "";
        const doc = new DOMParser().parseFromString(html, 'text/html');
        return doc.body.textContent || "";
    };

    const currentQuestion = questions[currentIndex] || {};
    const answeredCount = Object.keys(answers).length;

    const handleOptionSelect = (optionId, type) => {
        const qId = currentQuestion.id;
        let nextIdx = -1;

        setAnswers(prev => {
            const currentAns = prev[qId] || { selected_options: [] };
            let newOptions = [];

            if (['mcq_single', 'mcq_dropdown', 'true_false', 'yes_no', 'mcq_radio'].includes(type)) {
                newOptions = [optionId];
            } else {
                if (currentAns.selected_options?.includes(optionId)) {
                    newOptions = currentAns.selected_options.filter(id => id !== optionId);
                } else {
                    newOptions = [...(currentAns.selected_options || []), optionId];
                }
            }

            const newAnswers = {
                ...prev,
                [qId]: { ...currentAns, selected_options: newOptions }
            };

            // Calculate next index inside the update to be safe
            if (['mcq_single', 'mcq_dropdown', 'true_false', 'yes_no', 'mcq_radio'].includes(type)) {
                nextIdx = questions.findIndex((q, idx) => {
                    return idx > currentIndex && !newAnswers[q.id];
                });
            }

            return newAnswers;
        });

        // Side effect: Auto-advance
        if (nextIdx !== -1) {
            if (isJumpingRef.current) return;
            isJumpingRef.current = true;

            setTimeout(() => {
                setCurrentIndex(nextIdx);
                isJumpingRef.current = false;
            }, 400);
        }
    };

    const handleTextAnswer = (qId, text) => {
        setAnswers(prev => ({
            ...prev,
            [qId]: { ...(prev[qId] || {}), answer_text: text }
        }));
    };

    const handleMatchingSelect = (qId, optionId, matchValue) => {
        setAnswers(prev => {
            const current = prev[qId] || {};
            const matchingAnswers = current.matching_answers || {};
            return {
                ...prev,
                [qId]: { ...current, matching_answers: { ...matchingAnswers, [optionId]: matchValue } }
            };
        });
    };

    return (
        <div className="exam-preview-overlay">
            <div className="exam-preview-window">
                <button className="close-preview-btn" onClick={onClose} title="Close Preview">
                    <X size={18} />
                </button>

                {/* Header */}
                <header className="preview-header">
                    <div className="preview-header-left">
                        <div className="preview-brand">Mediamaticstudio</div>
                        <div className="preview-sub-brand">
                            | Mediamaticstudio Certified Exam [{exam.exam_code || 'SUBJECT'}]
                        </div>
                    </div>
                    <div className="preview-header-right">
                        {exam.display_countdown && (
                            <div className="preview-timer-container">
                                <Clock size={28} className="timer-icon" />
                                <div className="timer-values">
                                    <span className="timer-time">{formatTime(timeLeft)}</span>
                                    <span className="timer-duration">Duration: {exam.duration_minutes}:00</span>
                                </div>
                            </div>
                        )}
                    </div>
                </header>

                {/* Main Content */}
                <main className="preview-main">
                    <div className="preview-question-area">
                        {/* Info Bar */}
                        <div className="question-info-bar">
                            <div className="info-left">
                                <span className="info-item">
                                    <span className="info-label">Question:</span> {questions.length > 0 ? currentIndex + 1 : 0} of {questions.length}
                                </span>
                            </div>
                            <div className="info-right">
                                <span className="info-item">
                                    <span className="info-label">QID:</span> MMSQ{String(currentIndex + 1).padStart(3, '0')} [1Mark]
                                </span>
                                <span className="info-item">
                                    <span className="info-label">Section:</span> {currentQuestion.section_name || 'Default'}
                                </span>
                            </div>
                        </div>

                        {/* Question Card */}
                        <div className="question-content-card">
                            {questions.length > 0 ? (
                                <>
                                    <div className="question-text-display">
                                        <div dangerouslySetInnerHTML={{ __html: currentQuestion.question_text || 'No question text provided' }} />
                                    </div>

                                    <div className="options-grid">
                                        {/* MCQ Single / Multi / Radio / Dropdown / True-False / Yes-No / All-Correct */}
                                        {['mcq_single', 'mcq_radio', 'mcq_multi', 'mcq_multiple', 'true_false', 'yes_no', 'all_correct'].includes(currentQuestion.question_type) && (
                                            <div className="mcq-options-container" style={{ width: '100%' }}>
                                                {currentQuestion.options?.map((option, idx) => {
                                                    const letter = String.fromCharCode(65 + idx);
                                                    const isSelected = answers[currentQuestion.id]?.selected_options?.includes(option.id);

                                                    return (
                                                        <div
                                                            key={option.id}
                                                            className={`preview-option-item ${isSelected ? 'selected' : ''}`}
                                                            onClick={() => handleOptionSelect(option.id, currentQuestion.question_type)}
                                                        >
                                                            <div className="option-marker">
                                                                <div className="option-dot"></div>
                                                            </div>
                                                            <div className="option-text-container">
                                                                <span className="option-letter">{letter}.</span>
                                                                <span
                                                                    className="option-text-content"
                                                                    dangerouslySetInnerHTML={{ __html: option.option_text }}
                                                                />
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}

                                        {/* MCQ Dropdown */}
                                        {currentQuestion.question_type === 'mcq_dropdown' && (
                                            <div className="dropdown-answer-area">
                                                <select
                                                    className="exam-dropdown-select"
                                                    value={answers[currentQuestion.id]?.selected_options?.[0] || ''}
                                                    onChange={(e) => handleOptionSelect(e.target.value, 'mcq_dropdown')}
                                                >
                                                    <option value="">Select your answer</option>
                                                    {currentQuestion.options?.map((option, idx) => (
                                                        <option key={option.id} value={option.id}>
                                                            {String.fromCharCode(65 + idx)}. {stripHtml(option.option_text)}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        )}

                                        {/* Fill in the Blank */}
                                        {currentQuestion.question_type === 'fill_blank' && (
                                            <div className="text-answer-area">
                                                <input
                                                    type="text"
                                                    className="exam-text-input"
                                                    placeholder="Type your answer here..."
                                                    value={answers[currentQuestion.id]?.answer_text || ''}
                                                    onChange={(e) => handleTextAnswer(currentQuestion.id, e.target.value)}
                                                />
                                            </div>
                                        )}

                                        {/* Essay */}
                                        {currentQuestion.question_type === 'essay' && (
                                            <div className="text-answer-area">
                                                <textarea
                                                    className="exam-textarea"
                                                    placeholder="Write your essay here..."
                                                    rows={6}
                                                    value={answers[currentQuestion.id]?.answer_text || ''}
                                                    onChange={(e) => handleTextAnswer(currentQuestion.id, e.target.value)}
                                                />
                                            </div>
                                        )}

                                        {/* Matching Types */}
                                        {['matching', 'drag_match'].includes(currentQuestion.question_type) && (
                                            <div className="matching-options-area" style={{ width: '100%' }}>
                                                {currentQuestion.options?.map((option, idx) => (
                                                    <div key={option.id} className="matching-pair-row">
                                                        <div className="matching-prompt">
                                                            <span className="prompt-label">{idx + 1}.</span>
                                                            <span dangerouslySetInnerHTML={{ __html: option.option_text }} />
                                                        </div>
                                                        <div className="matching-connector">→</div>
                                                        <div className="matching-target">
                                                            <select
                                                                className="matching-select"
                                                                value={answers[currentQuestion.id]?.matching_answers?.[option.id] || ''}
                                                                onChange={(e) => handleMatchingSelect(currentQuestion.id, option.id, e.target.value)}
                                                            >
                                                                <option value="">Select Match</option>
                                                                {currentQuestion.options.map((target, tidx) => (
                                                                    <option key={tidx} value={target.match}>
                                                                        {target.match}
                                                                    </option>
                                                                ))}
                                                            </select>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {(!currentQuestion.options || currentQuestion.options.length === 0) && (
                                            <p className="no-options-warning">No options available for this question type ({currentQuestion.question_type}).</p>
                                        )}
                                    </div>
                                </>
                            ) : (
                                <div className="no-questions-placeholder">
                                    <HelpCircle size={48} color="#cbd5e1" />
                                    <h3>No Questions Found</h3>
                                    <p>This exam doesn't have any questions assigned yet.</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Sidebar Removed as per request */}
                </main>

                {/* Footer */}
                <footer className="preview-footer">
                    <div className="footer-left">
                        {/* Action buttons removed */}
                    </div>

                    <div className="footer-center">
                        <button
                            className="nav-btn btn-next"
                            disabled={currentIndex === questions.length - 1}
                            onClick={() => setCurrentIndex(prev => prev + 1)}
                        >
                            Next <ChevronRight size={20} />
                        </button>
                    </div>

                    <div className="footer-right">
                    </div>
                </footer>
            </div>
        </div>
    );
};

export default ExamPreview;
