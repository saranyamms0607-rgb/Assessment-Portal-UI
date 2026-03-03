import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import api from '../../services/api';
import { toast } from 'react-toastify';
import { Timer, X, HelpCircle, MessageSquare, Calculator } from 'lucide-react';
import './Exam.css';
import logoFull from '../../assets/logo.png';

const ExamPage = () => {
    const { examId, examCode } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const [exam, setExam] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [attemptId, setAttemptId] = useState(location.state?.attemptId || localStorage.getItem(`exam_attempt_id_${examCode}`));
    const [realExamId, setRealExamId] = useState(location.state?.examId || localStorage.getItem(`exam_real_id_${examCode}`));

    // Helper to check if stored data belongs to current attempt
    const getStoredValue = (key, defaultValue) => {
        const storedId = localStorage.getItem(`exam_attempt_id_${examCode}`);
        const currentId = location.state?.attemptId || attemptId;
        if (storedId && currentId && String(storedId) === String(currentId)) {
            const saved = localStorage.getItem(key);
            if (saved === null) return defaultValue;
            try {
                return key.includes('answers') ? JSON.parse(saved) : parseInt(saved);
            } catch (e) { return defaultValue; }
        }
        return defaultValue;
    };

    const [answers, setAnswers] = useState(() => getStoredValue(`exam_answers_${examCode}`, {}));
    const [loading, setLoading] = useState(true);
    const [timeLeftTotal, setTimeLeftTotal] = useState(() => getStoredValue(`exam_time_left_${examCode}`, null));
    const [timeLeftForQuestion, setTimeLeftForQuestion] = useState(null);
    const [durationPerQuestion, setDurationPerQuestion] = useState(null);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(() => getStoredValue(`exam_question_index_${examCode}`, 0));
    const timerRef = useRef(null);
    const questionTimerRef = useRef(null);
    const answersRef = useRef({});
    const isJumpingRef = useRef(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [tabSwitchCount, setTabSwitchCount] = useState(0);
    const [showSkipModal, setShowSkipModal] = useState(false);
    const [showSubmitModal, setShowSubmitModal] = useState(false);
    const [showJumpModal, setShowJumpModal] = useState(false);
    const [pendingJumpIndex, setPendingJumpIndex] = useState(null);
    const [ignoreSecurity, setIgnoreSecurity] = useState(false);

    // Audio context for ticking sound - shared across component
    const audioCtxRef = useRef(null);

    const playTick = () => {
        try {
            if (!audioCtxRef.current) {
                audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
            }
            const ctx = audioCtxRef.current;
            if (ctx.state === 'suspended') ctx.resume();

            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(800, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.05);

            gain.gain.setValueAtTime(0.1, ctx.currentTime); // Increased gain for better visibility/audibility
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start();
            osc.stop(ctx.currentTime + 0.1);
        } catch (e) { }
    };

    const formatTime = (seconds) => {
        if (seconds === null || seconds === undefined || seconds < 0) return "--:--";
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    // Resume audio context on first user interaction
    useEffect(() => {
        const resumeAudio = () => {
            if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
                audioCtxRef.current.resume();
            }
        };
        document.addEventListener('click', resumeAudio, { once: true });
        return () => document.removeEventListener('click', resumeAudio);
    }, []);

    const stripHtml = (html) => {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        return doc.body.textContent || "";
    };

    // Keep answersRef in sync with state and localStorage
    useEffect(() => {
        answersRef.current = answers;
        if (examCode) {
            localStorage.setItem(`exam_answers_${examCode}`, JSON.stringify(answers));
        }
    }, [answers, examCode]);

    useEffect(() => {
        if (examCode) {
            localStorage.setItem(`exam_question_index_${examCode}`, currentQuestionIndex.toString());
        }
    }, [currentQuestionIndex, examCode]);

    // ... (removed hasStarted)

    // Anti-cheat and strict environment
    useEffect(() => {
        const enterFullscreen = () => {
            const elem = document.documentElement;
            const request = elem.requestFullscreen || elem.webkitRequestFullscreen || elem.msRequestFullscreen;
            if (request) {
                request.call(elem).catch(() => {
                    // Fail silently to avoid console spam when browser blocks auto-fullscreen
                    // This is expected without user gesture. We proceed anyway.
                });
            }
        };

        const handleBeforeUnload = (e) => {
            if (!isSubmitting) {
                e.preventDefault();
                e.returnValue = "Strict restriction: Refreshing will NOT reset the exam. Do you want to leave?";
                return e.returnValue;
            }
        };

        const handleViolation = (message, type) => {
            if (isSubmitting || ignoreSecurity) return;

            setTabSwitchCount(prev => {
                const next = prev + 1;
                toast.error(`${message} (Violation ${next}/3)`, {
                    position: "top-center",
                    autoClose: 5000,
                    toastId: `${type}-${next}`
                });

                if (next >= 3) {
                    toast.error("Security violation limit reached: Auto-submitting exam...", { toastId: 'auto-submit' });
                    submitExam(true);
                }
                return next;
            });
        };

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden') {
                handleViolation("Switching tabs is strictly restricted!", "tab");
            }
        };

        const handleBlur = () => {
            if (!isSubmitting) {
                handleViolation("Window focus lost! Clicking outside is strictly restricted.", "blur");
            }
        };

        const preventContextMenu = (e) => e.preventDefault();
        const preventBack = () => {
            window.history.pushState(null, null, window.location.pathname);
        };

        const handleFullscreenChange = () => {
            if (!document.fullscreenElement && !isSubmitting) {
                handleViolation("Fullscreen exit is strictly restricted!", "fullscreen");
                // Try to re-enter (will likely fail, but good to try)
                enterFullscreen();
            }
        };

        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && !isSubmitting) {
                e.preventDefault();
                toast.error("Strict Protection: Escape key is disabled during the exam.");
            }
            if (e.key === 'Tab') {
                e.preventDefault();
                toast.warning("Tab key is disabled for security reasons.");
            }
            if (e.key === 'Meta' || e.key === 'Alt') {
                handleViolation("System shortcut keys are strictly restricted!", "shortcut");
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);
        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('blur', handleBlur);
        document.addEventListener('contextmenu', preventContextMenu);
        window.addEventListener('popstate', preventBack);
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('keydown', handleKeyDown);

        window.history.pushState(null, null, window.location.pathname);

        // Try to enter fullscreen automatically
        enterFullscreen();

        // Also try on first click anywhere
        const tryFsOnInteract = () => {
            enterFullscreen();
            document.removeEventListener('click', tryFsOnInteract);
        };
        document.addEventListener('click', tryFsOnInteract);

        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('blur', handleBlur);
            document.removeEventListener('contextmenu', preventContextMenu);
            window.removeEventListener('popstate', preventBack);
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            document.removeEventListener('keydown', handleKeyDown);
            document.removeEventListener('click', tryFsOnInteract);
        };
    }, [isSubmitting, ignoreSecurity]);

    // Auto-submit when total time runs out (fallback)
    useEffect(() => {
        if (timeLeftTotal === 0 && !isSubmitting && attemptId) {
            submitExam(true);
        }
    }, [timeLeftTotal, attemptId]);

    // Handle question timer timeout
    useEffect(() => {
        if (timeLeftForQuestion === 0 && !isSubmitting) {
            handleNext(true); // Force next on timeout
        }
    }, [timeLeftForQuestion, isSubmitting]);

    // Reset question timer when index changes
    useEffect(() => {
        if (durationPerQuestion !== null && !isSubmitting) {
            setTimeLeftForQuestion(durationPerQuestion);
        }
    }, [currentQuestionIndex, durationPerQuestion]);

    const initializationStarted = useRef(false);

    useEffect(() => {
        if (initializationStarted.current) return;
        initializationStarted.current = true;

        initializeExam();
        return () => {
            clearInterval(timerRef.current);
            clearInterval(questionTimerRef.current);
        };
    }, [examId, examCode]); // Removed realExamId and attemptId as they are set internally or stable

    const initializeExam = async () => {
        try {
            let workingExamId = realExamId || examId;
            let currentAttemptId = attemptId;

            // CRITICAL: If the attempt ID from state is different from storage, 
            // it means a new user is starting. Clear all stale data.
            const storedAttemptId = localStorage.getItem(`exam_attempt_id_${examCode}`);
            if (location.state?.attemptId && location.state.attemptId !== storedAttemptId) {
                console.log("New attempt detected. Clearing stale exam data...");
                Object.keys(localStorage).forEach(key => {
                    if (key.includes(examCode)) {
                        localStorage.removeItem(key);
                    }
                });
                // Re-sync basic state from the new attempt
                currentAttemptId = location.state.attemptId;
                setAttemptId(currentAttemptId);
                setAnswers({});
                setTimeLeftTotal(null);
                setTimeLeftForQuestion(null);
                setCurrentQuestionIndex(0);
            }

            if (!workingExamId && examCode) {
                const examInfoRes = await api.get(`/exams/by_code/${examCode}/?_t=${new Date().getTime()}`);
                workingExamId = examInfoRes.data.id;
                setRealExamId(workingExamId);
            }

            if (!currentAttemptId) {
                const guestStr = sessionStorage.getItem('guest_candidate');
                const guestData = guestStr ? JSON.parse(guestStr) : {};

                const attemptRes = await api.post('/results/attempts/', {
                    exam_id: workingExamId,
                    candidate_name: guestData.name,
                    candidate_email: guestData.email,
                    candidate_phone: guestData.phone
                });
                currentAttemptId = attemptRes.data.id;
                setAttemptId(currentAttemptId);
                localStorage.setItem(`exam_attempt_id_${examCode}`, currentAttemptId);
                localStorage.setItem(`exam_real_id_${examCode}`, workingExamId);
            } else {
                // Ensure the current valid ID is stored
                localStorage.setItem(`exam_attempt_id_${examCode}`, currentAttemptId);
            }

            const examRes = await api.get(`/exams/${workingExamId}/?_t=${new Date().getTime()}`);
            const examData = examRes.data;
            setExam(examData);

            const questionsRes = await api.get(`/exams/${workingExamId}/questions/?attempt_id=${currentAttemptId}&_t=${new Date().getTime()}`);
            const questionsData = questionsRes.data;
            setQuestions(questionsData);

            // Calculate per-question duration
            const totalDurationSec = (examData.duration_minutes || 60) * 60;
            const perQuestionSec = Math.floor(totalDurationSec / Math.max(1, questionsData.length));
            setDurationPerQuestion(perQuestionSec);

            // Set initial time if not resumed
            if (timeLeftTotal === null) {
                let durationSec = totalDurationSec;

                // If fixed time slot is enabled, the exam MUST finish at end_date
                if (examData.fixed_time_slot && examData.end_date) {
                    const now = new Date();
                    const end = new Date(examData.end_date);
                    const diffSec = Math.floor((end.getTime() - now.getTime()) / 1000);

                    // If time remaining until end_date is less than duration, use that instead
                    if (diffSec < durationSec) {
                        durationSec = Math.max(0, diffSec);
                    }
                }

                setTimeLeftTotal(durationSec);
            }

            // Set initial question timer
            setTimeLeftForQuestion(perQuestionSec);

            startTimers();

        } catch (error) {
            console.error(error);
            const errorMsg = error.response?.data?.error || "";
            if (errorMsg.includes("not active") || errorMsg.includes("already attempted")) {
                window.location.replace("https://www.google.com");
            } else {
                toast.error(errorMsg || "Failed to start exam");
                navigate('/candidate/dashboard');
            }
        } finally {
            setLoading(false);
        }
    };

    const startTimers = () => {
        // Global Timer
        timerRef.current = setInterval(() => {
            setTimeLeftTotal((prev) => {
                if (prev === null) return null;
                if (prev <= 1) {
                    return 0;
                }
                const newTime = prev - 1;
                if (newTime % 5 === 0) {
                    localStorage.setItem(`exam_time_left_${examCode}`, newTime.toString());
                }
                return newTime;
            });
        }, 1000);

        // Per-Question Timer
        questionTimerRef.current = setInterval(() => {
            setTimeLeftForQuestion((prev) => {
                if (prev === null) return null;
                if (prev <= 0) return 0;

                // Play ticking sound
                playTick();

                return prev - 1;
            });
        }, 1000);
    };

    const handleOptionSelect = (questionId, optionId, type) => {
        setAnswers(prev => {
            const current = prev[questionId] || { selected_options: [] };
            let newOptions = [];

            if (['mcq_single', 'mcq_radio', 'true_false', 'yes_no', 'mcq_dropdown'].includes(type)) {
                newOptions = [optionId];
            } else {
                if (current.selected_options.includes(optionId)) {
                    newOptions = current.selected_options.filter(id => id !== optionId);
                } else {
                    newOptions = [...current.selected_options, optionId];
                }
            }

            const newState = {
                ...prev,
                [questionId]: { ...current, selected_options: newOptions }
            };
            answersRef.current = newState;
            return newState;
        });

        // Auto-advance for single-choice types - MOVED OUTSIDE setAnswers
        if (['mcq_single', 'mcq_radio', 'true_false', 'yes_no', 'mcq_dropdown'].includes(type)) {
            if (isJumpingRef.current) return;
            isJumpingRef.current = true;

            setTimeout(() => {
                handleNext(true); // Don't show skip modal on auto-confirm
                isJumpingRef.current = false;
            }, 600);
        }
    };

    const handleTextAnswer = (questionId, text) => {
        setAnswers(prev => {
            const newState = {
                ...prev,
                [questionId]: { ...(prev[questionId] || {}), answer_text: text }
            };
            answersRef.current = newState; // Keep ref in sync synchronously
            return newState;
        });
    };

    const handleMatchingSelect = (questionId, optionId, matchValue) => {
        setAnswers(prev => {
            const current = prev[questionId] || {};
            const matchingAnswers = current.matching_answers || {};
            const newState = {
                ...prev,
                [questionId]: {
                    ...current,
                    matching_answers: { ...matchingAnswers, [optionId]: matchValue }
                }
            };
            answersRef.current = newState;
            return newState;
        });
    };

    const isQuestionAnswered = (questionId) => {
        const q = questions.find(qu => qu.id === questionId);
        if (!q) return false;
        const ans = answersRef.current[questionId];
        if (!ans) return false;

        if (['mcq_single', 'mcq_radio', 'mcq_multi', 'mcq_multiple', 'true_false', 'yes_no', 'all_correct', 'mcq_dropdown'].includes(q.question_type)) {
            return ans.selected_options && ans.selected_options.length > 0;
        }
        if (['fill_blank', 'essay', 'audio_answer'].includes(q.question_type)) {
            return ans.answer_text && ans.answer_text.trim() !== '';
        }
        if (['matching', 'drag_match'].includes(q.question_type)) {
            return ans.matching_answers && Object.keys(ans.matching_answers).length > 0;
        }
        return false;
    };

    const handleNext = (force = false) => {
        if (!force && !isQuestionAnswered(currentQuestion.id)) {
            setIgnoreSecurity(true);
            setShowSkipModal(true);
            return;
        }

        if (currentQuestionIndex < questions.length - 1) {
            setCurrentQuestionIndex(prev => prev + 1);
            setTimeLeftForQuestion(durationPerQuestion);
        } else {
            // Last question answered or times out -> auto submit
            submitExam(true);
        }
    };

    const confirmSkip = () => {
        setShowSkipModal(false);
        setIgnoreSecurity(false);
        if (currentQuestionIndex < questions.length - 1) {
            setCurrentQuestionIndex(prev => prev + 1);
        }
    };

    const cancelSkip = () => {
        setShowSkipModal(false);
        setIgnoreSecurity(false);
    };

    const handleSidebarClick = (idx) => {
        if (idx <= currentQuestionIndex) return;

        setPendingJumpIndex(idx);
        setShowJumpModal(true);
        setIgnoreSecurity(true);
    };

    const confirmJump = () => {
        if (pendingJumpIndex !== null) {
            setCurrentQuestionIndex(pendingJumpIndex);
        }
        setShowJumpModal(false);
        setPendingJumpIndex(null);
        setIgnoreSecurity(false);
    };

    const cancelJump = () => {
        setShowJumpModal(false);
        setPendingJumpIndex(null);
        setIgnoreSecurity(false);
    };

    const submitExam = async (auto = false) => {
        if (isSubmitting) return;

        if (!auto) {
            setIgnoreSecurity(true);
            setShowSubmitModal(true);
            return;
        }

        setIsSubmitting(true);
        setShowSubmitModal(false);
        setIgnoreSecurity(false);
        clearInterval(timerRef.current);
        clearInterval(questionTimerRef.current);

        // Use answersRef.current to get the latest state, even in stale closure scenarios
        const currentAnswers = answersRef.current;
        const formattedAnswers = Object.entries(currentAnswers).map(([qId, ans]) => ({
            question_id: qId,
            selected_options: ans.selected_options,
            answer_text: ans.answer_text
        }));

        try {
            await api.post(`/results/attempts/${attemptId}/submit/`, { answers: formattedAnswers });
            toast.success("Exam submitted successfully!");

            // Comprehensive cleanup of localStorage to prevent overlap for next user
            Object.keys(localStorage).forEach(key => {
                if (key.includes(examCode)) {
                    localStorage.removeItem(key);
                }
            });

            navigate(`/candidate/result/${attemptId}`, { replace: true });
        } catch (error) {
            toast.error("Failed to submit exam");
            setIsSubmitting(false);
        }
    };

    const getAnsweredCount = () => {
        return Object.values(answers).filter(ans => ans.selected_options && ans.selected_options.length > 0).length;
    };

    if (loading) return <div className="loading-container">Loading exam...</div>;

    const currentQuestion = questions[currentQuestionIndex];
    if (!currentQuestion) return <div className="loading-container">Error loading question</div>;

    const optionLabels = ['A', 'B', 'C', 'D', 'E', 'F'];

    return (
        <div className="exam-portal-layout">
            {/* Header */}
            <header className="portal-header">
                <div className="header-left">
                    <div className="logo-visibility-wrapper">
                        <img src={logoFull} alt="Mediamaticstudio" className="header-logo" />
                    </div>
                    <span className="exam-meta">| {exam?.title} [{exam?.exam_code}]</span>
                </div>

                <div className="header-right">
                    <div className="exam-timers-group">
                        <div className="total-exam-timer" title="Total exam time remaining">
                            <Timer size={18} className="timer-icon" />
                            <span className="timer-label">TOTAL:</span>
                            <span className={`timer-value ${timeLeftTotal < 300 ? 'urgent' : ''}`}>
                                {formatTime(timeLeftTotal)}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Cancel/Close button removed as per request */}
            </header>

            <main className="exam-main-content">
                <div className="exam-content-container">
                    {/* Top Info Bar */}
                    <div className="question-info-bar">
                        <span className="info-left">Question: {currentQuestionIndex + 1} of {questions.length}</span>
                        <div className="info-right">
                            <span className="qid-tag">QID: MMSQ{String(currentQuestionIndex + 1).padStart(3, '0')}</span>
                            <span className="mark-tag">[{currentQuestion.marks} Mark]</span>
                            <span className="section-tag">Section: {currentQuestion.section_name || 'Technical'}</span>
                        </div>
                    </div>

                    <div className="exam-grid">
                        {/* Question Area */}
                        <div className="question-area">
                            <div className="question-card">
                                <div className="question-header-flex">
                                    <h2 className="question-text" dangerouslySetInnerHTML={{ __html: currentQuestion.question_text }} />

                                    <div className="question-timer-wrapper inline-timer" title="Time remaining for this question">
                                        <div className="circular-timer-container large">
                                            <svg className="timer-svg" viewBox="0 0 100 100">
                                                <circle className="timer-bg" cx="50" cy="50" r="44" />
                                                <circle
                                                    className={`timer-progress ${(timeLeftForQuestion / durationPerQuestion) < 0.25 ? 'urgent' : 'safe'}`}
                                                    cx="50" cy="50" r="44"
                                                    style={{
                                                        strokeDashoffset: 276.46 - (276.46 * (timeLeftForQuestion || 0)) / (durationPerQuestion || 1)
                                                    }}
                                                />
                                            </svg>
                                            <div className="timer-text-content">
                                                <span className={`timer-seconds ${(timeLeftForQuestion / durationPerQuestion) < 0.25 ? 'urgent' : 'safe'}`}>
                                                    {timeLeftForQuestion > 60 ? formatTime(timeLeftForQuestion) : (timeLeftForQuestion ?? 0)}
                                                </span>
                                            </div>
                                        </div>
                                        <span className="q-timer-label">TIME LEFT</span>
                                    </div>
                                </div>

                                <div className="options-container">
                                    {/* MCQ Single / Multi / Radio / Dropdown */}
                                    {['mcq_single', 'mcq_radio', 'mcq_multi', 'mcq_multiple', 'true_false', 'yes_no', 'all_correct'].includes(currentQuestion.question_type) && (
                                        <div className="mcq-options-grid">
                                            {currentQuestion.options?.map((option, idx) => (
                                                <label
                                                    key={option.id}
                                                    className={`custom-option-card ${answers[currentQuestion.id]?.selected_options?.includes(option.id) ? 'active' : ''}`}
                                                >
                                                    <input
                                                        type={['mcq_single', 'mcq_radio', 'true_false', 'yes_no'].includes(currentQuestion.question_type) ? 'radio' : 'checkbox'}
                                                        name={`q-${currentQuestion.id}`}
                                                        className="hidden-radio"
                                                        checked={answers[currentQuestion.id]?.selected_options?.includes(option.id) || false}
                                                        onChange={() => handleOptionSelect(currentQuestion.id, option.id, currentQuestion.question_type)}
                                                    />
                                                    <div className="option-checkbox-circle"></div>
                                                    <span className="option-index-label">{optionLabels[idx]}.</span>
                                                    <span className="option-content" dangerouslySetInnerHTML={{ __html: option.option_text }} />
                                                </label>
                                            ))}
                                        </div>
                                    )}

                                    {/* MCQ Dropdown */}
                                    {currentQuestion.question_type === 'mcq_dropdown' && (
                                        <div className="dropdown-answer-area">
                                            <select
                                                className="exam-dropdown-select"
                                                value={answers[currentQuestion.id]?.selected_options?.[0] || ''}
                                                onChange={(e) => handleOptionSelect(currentQuestion.id, e.target.value, 'mcq_dropdown')}
                                            >
                                                <option value="">Select your answer</option>
                                                {currentQuestion.options?.map((option, idx) => (
                                                    <option key={option.id} value={option.id}>
                                                        {optionLabels[idx]}. {stripHtml(option.option_text)}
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
                                                rows={10}
                                                value={answers[currentQuestion.id]?.answer_text || ''}
                                                onChange={(e) => handleTextAnswer(currentQuestion.id, e.target.value)}
                                            />
                                        </div>
                                    )}

                                    {/* Audio Answer Placeholder */}
                                    {currentQuestion.question_type === 'audio_answer' && (
                                        <div className="audio-upload-area">
                                            <div className="audio-placeholder">
                                                <Video size={48} color="#94a3b8" />
                                                <p>Audio recording feature coming soon. Please describe your answer below or upload a file.</p>
                                                <textarea
                                                    className="exam-textarea"
                                                    placeholder="Describe your answer here..."
                                                    value={answers[currentQuestion.id]?.answer_text || ''}
                                                    onChange={(e) => handleTextAnswer(currentQuestion.id, e.target.value)}
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {/* Matching Types */}
                                    {['matching', 'drag_match'].includes(currentQuestion.question_type) && (
                                        <div className="matching-options-area">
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
                                </div>
                            </div>
                        </div>

                        {/* Sidebar Removed as per request */}
                    </div>
                </div>
            </main>

            {/* Footer */}
            <footer className="portal-footer">
                <div className="footer-left-content">
                    {/* Placeholder for symmetry */}
                </div>

                <div className="footer-center-actions">
                </div>

                <div className="footer-right-icons">
                </div>
            </footer>
            {/* Skip Confirmation Modal */}
            {showSkipModal && (
                <div className="custom-modal-overlay">
                    <div className="custom-modal-card">
                        <div className="modal-icon-warning">⚠️</div>
                        <h3 className="modal-title">Unanswered Question</h3>
                        <p className="modal-text">
                            You have not answered this question. Once you click <strong>Continue</strong>, you cannot come back to this question.
                        </p>
                        <div className="modal-actions">
                            <button className="btn-modal-cancel" onClick={cancelSkip}>Cancel</button>
                            <button className="btn-modal-continue" onClick={confirmSkip}>Continue Anyway</button>
                        </div>
                    </div>
                </div>
            )}
            {/* Final Submit Confirmation Modal */}
            {showSubmitModal && (
                <div className="custom-modal-overlay">
                    <div className="custom-modal-card">
                        <div className="modal-icon-submit">🎯</div>
                        <h3 className="modal-title">Finish Exam?</h3>
                        <p className="modal-text">
                            Are you sure you want to submit your exam now? You will not be able to change your answers after submission.
                        </p>
                        <div className="modal-actions">
                            <button className="btn-modal-cancel" onClick={() => { setShowSubmitModal(false); setIgnoreSecurity(false); }}>Cancel</button>
                            <button className="btn-modal-continue" onClick={() => submitExam(true)}>Submit Now</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Jump Confirmation Modal */}
            {showJumpModal && (
                <div className="custom-modal-overlay">
                    <div className="custom-modal-card">
                        <div className="modal-icon-warning">🚀</div>
                        <h3 className="modal-title">Jump to Question {pendingJumpIndex + 1}?</h3>
                        <p className="modal-text">
                            You are moving forward to a later question. Once you jump, you <strong>cannot return</strong> to any previous questions.
                        </p>
                        <div className="modal-actions">
                            <button className="btn-modal-cancel" onClick={cancelJump}>Cancel</button>
                            <button className="btn-modal-continue" onClick={confirmJump}>Jump Now</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const ArrowRight = ({ size, style }) => (
    <svg
        width={size}
        height={size}
        style={style}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
);

export default ExamPage;

