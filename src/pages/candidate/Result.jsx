import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { CheckCircle2, XCircle, Award, Target, Clock, ClipboardCheck, ArrowLeft, RotateCcw } from 'lucide-react';
import { toast } from 'react-toastify';
import './Result.css';

const ResultPage = () => {
    const { attemptId } = useParams();
    const navigate = useNavigate();
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchResult = async () => {
            try {
                const response = await api.get(`/results/attempts/${attemptId}/`);
                setResult(response.data);
            } catch (error) {
                toast.error("Failed to load result");
            } finally {
                setLoading(false);
            }
        };
        fetchResult();

        if (document.fullscreenElement) {
            if (document.exitFullscreen) document.exitFullscreen();
            else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
            else if (document.msExitFullscreen) document.msExitFullscreen();
        }

        const preventBack = () => {
            window.history.pushState(null, null, window.location.pathname);
        };

        window.history.pushState(null, null, window.location.pathname);
        window.addEventListener('popstate', preventBack);

        return () => window.removeEventListener('popstate', preventBack);
    }, [attemptId]);

    if (loading) return (
        <div className="loading-container-res">
            <div className="loader-ring"></div>
            <p>Analyzing Performance...</p>
        </div>
    );

    if (!result) return <div className="loading-container-res">Result not found or assessment strictly private.</div>;

    const passed = result.passed;
    const score = parseFloat(result.total_score) || 0;
    const totalMarks = parseFloat(result.exam_total_marks) || 100;
    const percentage = Math.min(100, Math.max(0, (score / totalMarks) * 100));

    // Calculate time taken
    const startTime = new Date(result.start_time);
    const endTime = result.end_time ? new Date(result.end_time) : new Date();
    const durationMs = endTime - startTime;
    const durationMins = Math.floor(durationMs / 60000);
    const durationSecs = Math.floor((durationMs % 60000) / 1000);

    const getScoreEmoji = (pct) => {
        if (pct >= 90) return '🏆';
        if (pct >= 85) return '🌟';
        if (pct >= 70) return '✨';
        if (pct >= 50) return '📈';
        return '📚';
    };

    const floatingEmojis = passed
        ? ['🥳', '🎉', '🎊', '🌟', '🏆', '🔥', '✨', '🎈']
        : ['📚', '✍️', '💡', '🧠', '⌛', '🎯'];

    return (
        <div className={`premium-result-wrapper ${passed ? 'state-success' : 'state-failed'}`}>
            <div className="blobs-container">
                <div className="blob blob-1"></div>
                <div className="blob blob-2"></div>
                <div className="blob blob-3"></div>
            </div>

            <div className="emoji-field">
                {[...Array(15)].map((_, i) => (
                    <span
                        key={i}
                        className="passive-emoji"
                        style={{
                            left: `${Math.random() * 100}%`,
                            top: `${Math.random() * 100}%`,
                            animationDelay: `${Math.random() * 8}s`,
                            fontSize: `${Math.random() * 20 + 20}px`
                        }}
                    >
                        {floatingEmojis[Math.floor(Math.random() * floatingEmojis.length)]}
                    </span>
                ))}
            </div>

            <div className="result-glass-container">
                <div className="result-glass-card">
                    <header className="res-header">
                        <div className="status-icon-badge">
                            {passed ? <CheckCircle2 size={40} /> : <XCircle size={40} />}
                        </div>
                        <h1 className="res-title">{passed ? 'Congratulations!' : 'Better Luck!'}</h1>
                        <p className="res-subtitle">{result.exam_title}</p>
                    </header>

                    <div className="main-stats-section">
                        <div className="percentage-gauge">
                            <svg viewBox="0 0 100 100">
                                <circle className="gauge-bg" cx="50" cy="50" r="45" />
                                <circle
                                    className="gauge-fill"
                                    cx="50" cy="50" r="45"
                                    style={{ strokeDashoffset: 283 - (283 * percentage) / 100 }}
                                />
                            </svg>
                            <div className="gauge-text">
                                <span className="perc-val">{percentage.toFixed(0)}%</span>
                                <span className="perc-label">Result Score</span>
                            </div>
                        </div>

                        <div className="summary-grid">
                            <div className="stat-card">
                                <Award className="icon-maroon" size={20} />
                                <div className="stat-info">
                                    <span className="stat-label">Marks Awarded</span>
                                    <span className="stat-value">{score.toFixed(1)} / {totalMarks.toFixed(1)}</span>
                                </div>
                            </div>
                            <div className="stat-card">
                                <Target className="icon-maroon" size={20} />
                                <div className="stat-info">
                                    <span className="stat-label">Total Questions</span>
                                    <span className="stat-value">{result.total_questions || 'N/A'}</span>
                                </div>
                            </div>
                            <div className="stat-card">
                                <Clock className="icon-maroon" size={20} />
                                <div className="stat-info">
                                    <span className="stat-label">Time Taken</span>
                                    <span className="stat-value">{durationMins}m {durationSecs}s</span>
                                </div>
                            </div>
                            <div className="stat-card">
                                <ClipboardCheck className="icon-maroon" size={20} />
                                <div className="stat-info">
                                    <span className="stat-label">Status</span>
                                    <span className={`stat-value-status ${passed ? 'pass' : 'fail'}`}>
                                        {passed ? 'PASSED' : 'FAILED'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* <div className="res-footer-actions">
                        <button onClick={() => navigate('/candidate/dashboard')} className="btn-res-primary">
                            <ArrowLeft size={18} /> Back to Dashboard
                        </button> */}
                    {/* Optional Retake if policy allows - but for now just showing dashboard */}
                    {/* </div> */}
                </div>

                <div className="feedback-section">
                    <p>“{passed ? 'You have demonstrated excellent understanding of the subject matter. Keep up the great work!' : 'Don\'t be discouraged. Review the sections where you missed marks and try again in the next cycle.'}”</p>
                </div>
            </div>
        </div>
    );
};

export default ResultPage;
