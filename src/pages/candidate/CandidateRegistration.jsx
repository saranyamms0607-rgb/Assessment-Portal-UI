
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { toast } from 'react-toastify';
import { User, Mail, Phone, ArrowRight, ClipboardCheck, Shield, Monitor, AlertTriangle, AlertCircle } from 'lucide-react';
import './CandidateRegistration.css';
import logoText from '../../assets/logo_text.png';
import logoSymbol from '../../assets/logo_symbol.png';

const CandidateRegistration = () => {
    const { examCode } = useParams();
    const navigate = useNavigate();
    const [exam, setExam] = useState(null);
    const [loading, setLoading] = useState(true);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: ''
    });
    const [showRules, setShowRules] = useState(false);
    const [isStarting, setIsStarting] = useState(false);
    const [isInvited, setIsInvited] = useState(false);

    useEffect(() => {
        // Clear ANY stale exam data from previous sessions on this browser 
        Object.keys(localStorage).forEach(key => {
            if (key.includes(examCode)) {
                localStorage.removeItem(key);
            }
        });

        const urlParams = new URLSearchParams(window.location.search);
        const token = urlParams.get('token');

        if (token) {
            handleInvitation(token);
        } else {
            fetchExamInfo();
        }
    }, [examCode]);

    const handleInvitation = async (token) => {
        try {
            setLoading(true);
            const response = await api.get(`/exams/validate-invitation/${token}/`);
            const { candidate, exam } = response.data;

            setExam(exam);
            setFormData({
                name: candidate.full_name,
                email: candidate.email,
                phone: candidate.phone || ''
            });
            setIsInvited(true);
            setShowRules(true); // Skip form, show rules directly
        } catch (error) {
            console.error("Invitation validation error:", error);
            toast.error("Invalid or expired invitation link. Please enter your details manually.");
            fetchExamInfo();
        } finally {
            setLoading(false);
        }
    };

    const fetchExamInfo = async () => {
        try {
            const response = await api.get(`/exams/by_code/${examCode}/?_t=${new Date().getTime()}`);
            setExam(response.data);
        } catch (error) {
            console.error("Exam fetch error:", error);
            if (error.response?.status === 404) {
                toast.error("This assessment is either invalid, inactive, or has been deleted.");
            } else {
                toast.error("Unable to connect to the assessment server. Please check your connection.");
            }
            // Removed: navigate('/login');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmitForm = (e) => {
        e.preventDefault();
        if (!formData.name || !formData.email) {
            toast.warning("Please fill required fields");
            return;
        }
        setShowRules(true);
    };

    const handleStartExam = async () => {
        setIsStarting(true);
        try {
            const response = await api.post('/results/attempts/', {
                exam_id: exam.id,
                candidate_name: formData.name,
                candidate_email: formData.email,
                candidate_phone: formData.phone
            });

            // Clear ANY existing local storage for this exam code to prevent overlap on shared computers
            Object.keys(localStorage).forEach(key => {
                if (key.includes(examCode)) {
                    localStorage.removeItem(key);
                }
            });

            // Store registration info in session/local storage for the duration of the exam
            sessionStorage.setItem('guest_candidate', JSON.stringify(formData));

            // Navigate to the exam page with the attempt ID
            navigate(`/candidate/quiz/${examCode}/start`, {
                state: {
                    attemptId: response.data.id,
                    examId: exam.id
                }
            });
        } catch (error) {
            toast.error(error.response?.data?.error || "Failed to register candidate");
            setIsStarting(false);
        }
    };

    const isFormValid = formData.name.trim() !== '' &&
        formData.email.trim() !== '' &&
        /\S+@\S+\.\S+/.test(formData.email) &&
        (formData.phone === '' || formData.phone.length === 10);

    if (loading) return <div className="loading-reg">Loading Exam Details...</div>;

    return (
        <div className="registration-overlay">
            <div className="registration-card">
                {/* Left Side - Exam Info */}
                <div className="reg-card-left">
                    <div className="reg-exam-title-group">
                        <div className="reg-brand-container">
                            <img src={logoSymbol} alt="Logo Symbol" className="reg-logo-symbol" />
                            <img src={logoText} alt="Mediamatic Studio" className="reg-logo-text" />
                        </div>
                        <h1>{exam?.title}</h1>
                    </div>

                    <div className="reg-info-item">
                        <div className="reg-info-icon"><ClipboardCheck size={20} /></div>
                        <div className="reg-info-text">
                            <strong>{exam?.question_count !== undefined ? exam.question_count : '...'} Questions</strong>
                            <span>Total questions to answer</span>
                        </div>
                    </div>

                    <div className="reg-info-item">
                        <div className="reg-info-icon"><User size={20} /></div>
                        <div className="reg-info-text">
                            <strong>{exam?.duration_minutes} Minutes</strong>
                            <span>Total duration for this exam</span>
                        </div>
                    </div>

                    {exam?.exam_availability === 'specific' && (
                        <div className="reg-info-item timing-warning">
                            <div className="reg-info-icon"><ClipboardCheck size={20} /></div>
                            <div className="reg-info-text">
                                <strong>Exam Window</strong>
                                <span>{new Date(exam.start_date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })} - {new Date(exam.end_date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span>
                            </div>
                        </div>
                    )}
                </div>

                {/* Right Side - Form */}
                <div className="reg-card-right">
                    <div className="reg-form-header">
                        <h2>Details</h2>
                        {exam?.availability_status !== 'available' ? (
                            <div className="availability-error-box">
                                <p className="error-msg">{exam?.error_message || 'This exam is not available at this time.'}</p>
                                {exam?.server_time && (
                                    <p style={{ fontSize: '0.75rem', marginTop: '4px', opacity: 0.7 }}>
                                        Server Time: {new Date(exam.server_time).toLocaleString()}
                                    </p>
                                )}
                            </div>
                        ) : (
                            <p>Enter your details to begin the assessment.</p>
                        )}
                    </div>

                    <form className="reg-form" onSubmit={handleSubmitForm}>
                        <div className={exam?.availability_status !== 'available' ? 'form-disabled' : ''}>
                            <label className="input-label">Full Name</label>
                            <div className="input-container">
                                <input
                                    type="text"
                                    placeholder="e.g. John Doe"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                />
                                <User size={20} className="input-icon" />
                            </div>
                        </div>

                        <div>
                            <label className="input-label">Email Address</label>
                            <div className="input-container">
                                <input
                                    type="email"
                                    placeholder="e.g. john@example.com"
                                    required
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                />
                                <Mail size={20} className="input-icon" />
                            </div>
                        </div>

                        <div>
                            <label className="input-label">Phone Number <span style={{ fontWeight: 400, color: '#9ca3af' }}>(Optional)</span></label>
                            <div className="input-container">
                                <input
                                    type="tel"
                                    placeholder="e.g. 9876543210"
                                    value={formData.phone}
                                    onChange={(e) => {
                                        const val = e.target.value.replace(/\D/g, ''); // Remove non-digits
                                        if (val.length <= 10) {
                                            setFormData({ ...formData, phone: val });
                                        }
                                    }}
                                />
                                <Phone size={20} className="input-icon" />
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="btn-start-exam"
                            disabled={!isFormValid}
                        >
                            <ArrowRight size={20} />
                        </button>
                    </form>
                </div>
            </div>

            {/* Rules Modal */}
            {showRules && (
                <div className="rules-modal-overlay">
                    <div className="rules-modal-card">
                        <div className="rules-header">
                            <div className="rules-icon-box">
                                <Shield size={32} color="#fff" />
                            </div>
                            <h3>Examination Guidelines</h3>
                            <p>Please review the mandatory proctoring conditions before you begin.</p>
                        </div>

                        <div className="rules-grid">
                            <div className="rules-side">
                                <div className="rule-box">
                                    <div className="rule-icon"><Monitor size={20} /></div>
                                    <div className="rule-text">
                                        <strong>Fullscreen Enforcement</strong>
                                        <span>The examination will run in Fullscreen mode. Closing or exiting fullscreen counts as a violation.</span>
                                    </div>
                                </div>

                                <div className="rule-box">
                                    <div className="rule-icon"><AlertCircle size={20} /></div>
                                    <div className="rule-text">
                                        <strong>No Tab Switching</strong>
                                        <span>Do not switch tabs or minimize the browser window. We detect focus loss.</span>
                                    </div>
                                </div>
                            </div>

                            <div className="rules-side">
                                <div className="rule-box warning">
                                    <div className="rule-icon"><AlertTriangle size={20} /></div>
                                    <div className="rule-text">
                                        <strong>Automatic Termination</strong>
                                        <span>Multiple security violations or re-entering will result in automatic submission.</span>
                                    </div>
                                </div>

                                <div className="rule-box info">
                                    <div className="rule-icon"><ClipboardCheck size={20} /></div>
                                    <div className="rule-text">
                                        <strong>Timed Questions</strong>
                                        <span>Each question has a timer. When the timer finishes, it automatically moves to the next question.</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="rules-footer">
                            <button
                                className="btn-cancel-rules"
                                onClick={() => {
                                    if (isInvited) {
                                        window.close();
                                        // Fallback if window.close() is blocked
                                        if (!window.closed) {
                                            toast.info("Process cancelled. You may close this tab.");
                                            // Optional: redirect to a generic page or valid exit
                                            // navigate('/'); 
                                        }
                                    } else {
                                        setShowRules(false);
                                    }
                                }}
                            >
                                Cancel
                            </button>
                            <button
                                className="btn-confirm-rules"
                                onClick={handleStartExam}
                                disabled={isStarting}
                            >
                                {isStarting ? 'Preparing...' : 'I Agree, Start Examination'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CandidateRegistration;
