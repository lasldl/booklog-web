import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from './AuthContext.jsx';

export default function RequireAuth() {
    const { member, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return <p className="muted">불러오는 중...</p>;
    }
    if (!member) {
        return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    }
    return <Outlet />;
}