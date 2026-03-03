import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut } from 'lucide-react';
import './CandidateLayout.css';
import logoFull from '../assets/logo.png';

const CandidateLayout = () => {
    const { logout, user } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    // Hide header for exam and result pages
    const hideHeader = location.pathname.includes('/candidate/exam/') || location.pathname.includes('/candidate/result/');

    return (
        <div className="candidate-layout">
            {!hideHeader && (
                <header className="candidate-header">
                    <div className="header-container">
                        <img src={logoFull} alt="Mediamaticstudio" className="candidate-logo" onClick={() => navigate('/candidate/dashboard')} style={{ cursor: 'pointer' }} />
                        <div className="header-user">
                            <span className="user-greeting">Hi, {user?.username}</span>
                            <button onClick={handleLogout} className="logout-icon-btn" title="Logout">
                                <LogOut size={20} />
                            </button>
                        </div>
                    </div>
                </header>
            )}

            <main className="candidate-content">
                <Outlet />
            </main>
        </div>
    );
};

export default CandidateLayout;
