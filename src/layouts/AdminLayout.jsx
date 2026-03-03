import { useState, useEffect } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    LayoutDashboard,
    FileText,
    Users,
    HelpCircle,
    Settings,
    Bell,
    LogOut,
    Menu,
    Award
} from 'lucide-react';
import { format } from 'date-fns';
import api from '../services/api';
import logoText from '../assets/logo_text.png';
import logoSymbol from '../assets/logo_symbol.png';
import './AdminLayout.css';

const AdminLayout = () => {
    const { logout, user } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [currentTime, setCurrentTime] = useState(new Date());
    const [counts, setCounts] = useState({
        exams: 0,
        candidates: 0,
        questions: 0,
        results: 0
    });

    const [sidebarOpen, setSidebarOpen] = useState(false);

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    // Close sidebar on navigation (mobile)
    useEffect(() => {
        setSidebarOpen(false);
    }, [location.pathname]);

    // Fetch counts from API
    useEffect(() => {
        const fetchCounts = async () => {
            try {
                const t = new Date().getTime();
                const [examsRes, resultsRes, questionsRes, candidatesRes] = await Promise.all([
                    api.get('/exams/', { params: { _t: t } }),
                    api.get('/results/attempts/', { params: { _t: t } }),
                    api.get('/questions/', { params: { _t: t } }),
                    api.get('/auth/candidates/', { params: { _t: t } })
                ]);

                // Helper to get count from various response formats
                const getCount = (res) => {
                    const data = res.data;
                    if (data.count !== undefined) return data.count;
                    if (Array.isArray(data)) return data.length;
                    if (data.results && Array.isArray(data.results)) return data.results.length;
                    return 0;
                };

                const newCounts = {
                    exams: getCount(examsRes),
                    results: getCount(resultsRes),
                    questions: getCount(questionsRes),
                    candidates: getCount(candidatesRes)
                };

                setCounts(newCounts);
            } catch (error) {
                console.error('Failed to fetch counts:', error);
            }
        };

        fetchCounts();
        const interval = setInterval(fetchCounts, 30000);
        return () => clearInterval(interval);
    }, []);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const isActive = (path) => location.pathname.startsWith(path) ? 'active' : '';

    return (
        <div className={`admin-layout ${sidebarOpen ? 'sidebar-open' : ''}`}>
            {/* Mobile Overlay */}
            {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)}></div>}

            <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
                <div className="sidebar-header">
                    <div className="brand-logo">
                        <img src={logoSymbol} alt="Logo Symbol" className="logo-symbol" />
                        <img src={logoText} alt="Mediamatic Studio" className="logo-text" />
                    </div>
                </div>

                <nav className="sidebar-nav">
                    <Link to="/admin/dashboard" className={`nav-link ${isActive('/admin/dashboard')}`}>
                        <LayoutDashboard size={18} className="nav-icon" />
                        <span>Dashboard</span>
                    </Link>
                    <Link to="/admin/exams" className={`nav-link ${isActive('/admin/exams')}`}>
                        <FileText size={18} className="nav-icon" />
                        <span>Assessments</span>
                        <span className="counter-badge">{counts.exams}</span>
                    </Link>

                    <Link to="/admin/questions" className={`nav-link ${isActive('/admin/questions')}`}>
                        <HelpCircle size={18} className="nav-icon" />
                        <span>Questions</span>
                        <span className="counter-badge">{counts.questions}</span>
                    </Link>
                    <Link to="/admin/candidates" className={`nav-link ${isActive('/admin/candidates')}`}>
                        <Users size={18} className="nav-icon" />
                        <span>Candidates</span>
                        <span className="counter-badge">{counts.candidates}</span>
                    </Link>
                    <Link to="/admin/results" className={`nav-link ${isActive('/admin/results')}`}>
                        <Award size={18} className="nav-icon" />
                        <span>Results</span>
                        <span className="counter-badge">{counts.results}</span>
                    </Link>

                    <div style={{ marginTop: 'auto', width: '100%' }}>
                        <Link to="/admin/settings" className={`nav-link ${isActive('/admin/settings')}`}>
                            <Settings size={18} className="nav-icon" />
                            <span>Settings</span>
                        </Link>
                        <Link to="/admin/help" className={`nav-link ${isActive('/admin/help')}`}>
                            <HelpCircle size={18} className="nav-icon" />
                            <span>Help & Support</span>
                        </Link>
                    </div>
                </nav>
            </aside>

            <div className="main-content">
                <header className="top-bar">
                    <button className="mobile-menu-toggle" onClick={() => setSidebarOpen(true)}>
                        <Menu size={24} />
                    </button>

                    <h2 className="page-title-header">{
                        location.pathname.includes('dashboard') ? 'Dashboard' :
                            location.pathname.includes('exams') ? 'Assessments' :
                                location.pathname.includes('questions') ? 'Questions' :
                                    location.pathname.includes('candidates') ? 'Candidates' :
                                        location.pathname.includes('results') ? 'Results' :
                                            location.pathname.includes('settings') ? 'Settings' :
                                                location.pathname.includes('help') ? 'Help & Support' : 'Admin Portal'
                    }</h2>

                    <div className="header-center-date">
                        {format(currentTime, 'dd MMM yyyy hh:mm:ss a EEEE')}
                    </div>

                    <div className="user-profile-section">
                        <div className="user-info">
                            <span className="user-name">Welcome, {user?.username || 'admin'}</span>
                            <span className="user-role">{user?.is_superuser ? 'ADMINISTRATOR' : 'STAFF'}</span>
                        </div>
                        <div className="user-avatar">
                            {user?.username?.charAt(0).toUpperCase() || 'A'}
                        </div>
                        <button onClick={handleLogout} className="logout-btn" title="Logout">
                            <LogOut size={18} />
                        </button>
                    </div>
                </header>

                <main className="content-area">
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default AdminLayout;
