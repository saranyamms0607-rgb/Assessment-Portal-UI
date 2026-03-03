import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ allowedRoles = [] }) => {
    const { user } = useAuth();

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    const canAccess = allowedRoles.length === 0 ||
        allowedRoles.includes(user.user_type) ||
        (allowedRoles.includes('admin') && user.is_superuser);

    if (!canAccess) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
};

export default ProtectedRoute;
