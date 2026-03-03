
import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import {
    Download, Mail, FileText, Upload,
    ArrowLeft, Image as ImageIcon,
    FileType
} from 'lucide-react';
import { toast } from 'react-toastify';
import './PrintExam.css';

const PrintExam = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [exam, setExam] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, [id]);

    const fetchData = async () => {
        try {
            const [examRes, questRes] = await Promise.all([
                api.get(`/exams/${id}/`),
                api.get(`/exams/${id}/questions/?page_size=1000`)
            ]);
            setExam(examRes.data);
            const qData = questRes.data.results || questRes.data;
            setQuestions(Array.isArray(qData) ? qData : []);
        } catch (error) {
            toast.error("Failed to load exam data for printing");
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="loading-container">Loading...</div>;
    if (!exam) return <div className="loading-container">Exam not found</div>;

    return (
        <div className="print-exam-page">
            <div className="print-exam-header-nav">
                <Link to="/admin/exams" className="back-link">
                    <ArrowLeft size={16} /> Back to Exams
                </Link>
            </div>

            <div className="print-exam-content">
                {/* PDF/Paper View */}
                <div className="paper-container">
                    <div className="paper-header">
                        <div className="paper-header-left">
                            <h1>Mediamaticstudio</h1>
                            <p>Mediamaticstudio Certified Exam [{exam.exam_code || 'SUBJECT'}]</p>

                            <div className="user-info-fields">
                                <div className="info-field">
                                    <span className="field-label">Name:</span>
                                    <div className="field-line"></div>
                                </div>
                                <div className="info-field">
                                    <span className="field-label">Date:</span>
                                    <div className="field-line"></div>
                                </div>
                            </div>
                        </div>
                        <div className="paper-header-right">
                            <div className="exam-id-badge">Exam ID: 001</div>
                            <div className="logo-placeholder">
                                <ImageIcon size={32} color="#ccc" />
                            </div>
                        </div>
                    </div>

                    <div className="print-questions-list">
                        {questions.map((q, idx) => (
                            <div key={q.id} className="print-question-box">
                                <div className="question-box-header">
                                    <span>Question: {idx + 1} of {questions.length}</span>
                                    <span>Marks: {parseFloat(q.marks).toFixed(2) || '1.00'}</span>
                                </div>
                                <div className="question-box-body">
                                    <div className="print-q-text" dangerouslySetInnerHTML={{ __html: q.question_text }} />

                                    <div className="print-options-grid">
                                        {q.options?.slice(0, 4).map((opt, oIdx) => (
                                            <div key={opt.id} className="print-option">
                                                <div className="print-radio-circle"></div>
                                                <span className="print-option-label">
                                                    {String.fromCharCode(65 + oIdx)}. <span dangerouslySetInnerHTML={{ __html: opt.option_text }} />
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Sidebar Controls */}
                <div className="print-sidebar">
                    <h2 className="sidebar-title">Print Question Paper</h2>

                    <div className="action-buttons">
                        <button className="btn-print-action" onClick={() => window.print()}>
                            <FileType size={18} /> Download & Print
                        </button>
                        <button className="btn-print-action">
                            <Mail size={18} /> Send Email
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PrintExam;
