import { useState, useEffect } from 'react';
import api from '../../services/api';
import { Users, FileText, CheckCircle, Clock, TrendingUp } from 'lucide-react';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer
} from 'recharts';
import './Dashboard.css';

const StatCard = ({ title, value, icon: Icon, colorClass }) => (
    <div className={`stat-card ${colorClass}`}>
        <div className="stat-content">
            <div className="stat-info">
                <p className="stat-label">{title}</p>
                <p className="stat-value">{value}</p>
            </div>
            <div className="stat-icon-wrapper">
                <Icon size={24} />
            </div>
        </div>
    </div>
);

const AdminDashboard = () => {
    const [stats, setStats] = useState({
        total_exams: 0,
        total_candidates: 0,
        total_questions: 0,
        total_attempts: 0,
        total_pass: 0,
        total_fail: 0,
        recent_activities: [],
        recent_results: [],
        trends: [],
        section_distribution: []
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const response = await api.get('/auth/dashboard/', {
                    params: { _t: new Date().getTime() }
                });
                setStats(response.data);
            } catch (error) {
                console.error("Error fetching stats", error);
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, []);

    const getRelativeTime = (dateString) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffInSeconds = Math.floor((now - date) / 1000);
        if (diffInSeconds < 60) return 'Just now';
        if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
        if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
        return `${Math.floor(diffInSeconds / 86400)}d ago`;
    };

    const getActionColor = (action) => {
        const colors = {
            'login': 'bg-blue',
            'logout': 'bg-gray',
            'exam_start': 'bg-orange',
            'exam_submit': 'bg-green',
            'exam_create': 'bg-maroon',
            'question_add': 'bg-gold',
            'candidate_add': 'bg-blue'
        };
        return colors[action] || 'bg-gray';
    };

    if (loading) return <div className="loading-state">Loading portal metrics...</div>;

    return (
        <div className="admin-dashboard">
            <div className="stats-grid">
                <StatCard
                    title="Exams Created"
                    value={stats.total_exams}
                    icon={FileText}
                    colorClass="card-maroon"
                />
                <StatCard
                    title="Total Questions"
                    value={stats.total_questions}
                    icon={CheckCircle}
                    colorClass="card-gold"
                />
                <StatCard
                    title="Registered Users"
                    value={stats.total_candidates}
                    icon={Users}
                    colorClass="card-blue"
                />
                <StatCard
                    title="Total Pass"
                    value={stats.total_pass}
                    icon={CheckCircle}
                    colorClass="card-green"
                />
                <StatCard
                    title="Total Fail"
                    value={stats.total_fail}
                    icon={Clock}
                    colorClass="card-red"
                />
            </div>

            <div className="dashboard-charts-section">
                <div className="chart-card">
                    <div className="chart-header">
                        <h3>Registration & Usage Trends</h3>
                        <div className="chart-legend-custom">
                            <span className="dot-exams"></span> Exams
                            <span className="dot-candidates"></span> Candidates
                        </div>
                    </div>
                    <div className="chart-container">
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart
                                data={stats.trends}
                                margin={{
                                    top: 20,
                                    right: 30,
                                    left: 20,
                                    bottom: 5,
                                }}
                            >
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6b7280' }} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6b7280' }} />
                                <Tooltip
                                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                                    cursor={{ fill: 'rgba(77, 25, 29, 0.05)' }}
                                />
                                <Bar dataKey="exams" fill="#4d191d" radius={[4, 4, 0, 0]} barSize={20} />
                                <Bar dataKey="candidates" fill="#d4af37" radius={[4, 4, 0, 0]} barSize={20} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="recent-activity-card">
                    <div className="chart-header">
                        <h3>System Logs</h3>
                    </div>
                    <div className="activity-list">
                        {stats.recent_activities?.length > 0 ? (
                            stats.recent_activities.map((activity, idx) => (
                                <div className="activity-item" key={idx}>
                                    <div className={`activity-dot ${getActionColor(activity.action)}`}></div>
                                    <div className="activity-details">
                                        <p className="activity-text">
                                            <strong>{activity.user_username}</strong>: {activity.description}
                                        </p>
                                        <span className="activity-time">{getRelativeTime(activity.created_at)}</span>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="empty-activity">No system events recorded</div>
                        )}
                    </div>
                </div>
            </div>

            <div className="dashboard-secondary-section">
                <div className="results-snapshot-card">
                    <div className="chart-header">
                        <h3>Recent Exam Submissions</h3>
                    </div>
                    <div className="results-table-wrapper">
                        <table className="dashboard-table">
                            <thead>
                                <tr>
                                    <th>Candidate</th>
                                    <th>Exam</th>
                                    <th>Score</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {stats.recent_results?.map((res, idx) => (
                                    <tr key={idx}>
                                        <td>{res.candidate}</td>
                                        <td>{res.exam}</td>
                                        <td>{res.score}%</td>
                                        <td>
                                            <span className={`status-pill ${res.passed ? 'pass' : 'fail'}`}>
                                                {res.passed ? 'Passed' : 'Failed'}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                                {stats.recent_results?.length === 0 && (
                                    <tr>
                                        <td colSpan="4" className="text-center">No results available</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="section-distribution-card">
                    <div className="chart-header">
                        <h3>Question Distribution</h3>
                    </div>
                    <div className="section-stats-list">
                        {stats.section_distribution?.map((sec, idx) => (
                            <div className="section-stat-item" key={idx}>
                                <span className="section-name">{sec.name}</span>
                                <div className="section-progress-bar">
                                    <div
                                        className="section-progress-fill"
                                        style={{ width: `${(sec.value / stats.total_questions) * 100}%` }}
                                    ></div>
                                </div>
                                <span className="section-count">{sec.value}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;
