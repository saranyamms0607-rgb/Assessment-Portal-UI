import { useState, useEffect } from 'react';
import api from '../../services/api';
import { Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import './Dashboard.css';

const CandidateDashboard = () => {
    const [exams, setExams] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        fetchExams();
    }, []);

    const fetchExams = async () => {
        try {
            const response = await api.get('/exams/');
            const data = response.data.results || response.data;
            setExams(data);
        } catch (error) {
            toast.error("Failed to load exams");
        } finally {
            setLoading(false);
        }
    };

    const startExam = (examId) => {
        if (window.confirm("Are you sure you want to start the exam? The timer will start immediately.")) {
            navigate(`/candidate/exam/${examId}`);
        }
    };

    return (
        <div className="dashboard-container">
            <h2 className="dashboard-title">Available Exams</h2>

            <div className="exams-grid">
                {exams.map(exam => (
                    <div key={exam.id} className="exam-card">
                        <div className="exam-card-header">
                            <div>
                                <h3 className="exam-title">{exam.title}</h3>
                                <p className="exam-desc">{exam.description || 'No description available.'}</p>
                            </div>
                            <span className="duration-badge">
                                {exam.duration_minutes} min
                            </span>
                        </div>

                        <div className="exam-footer">
                            <div className="exam-meta">
                                <span>{exam.question_count} Questions</span>
                            </div>

                            <button
                                onClick={() => startExam(exam.id)}
                                className="btn-primary start-btn"
                            >
                                <Play size={16} />
                                <span>Start Exam</span>
                            </button>
                        </div>
                    </div>
                ))}

                {exams.length === 0 && !loading && (
                    <div className="no-exams">
                        No exams currently available for you.
                    </div>
                )}
            </div>
        </div>
    );
};

export default CandidateDashboard;
