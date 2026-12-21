import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext.jsx';

export default function Layout() {
    const { member, logout } = useAuth();
    const navigate = useNavigate();

    async function handleLogout() {
        await logout();
        navigate('/');
    }

    return (
        <div className="app">
            <header className="header">
                <Link to="/" className="logo">BookLog</Link>
                <nav className="nav">
                    <NavLink to="/search">책 검색</NavLink>
                    <NavLink to="/shelf">내 서재</NavLink>
                    <NavLink to="/records">내 기록</NavLink>
                    <NavLink to="/stats">통계</NavLink>
                    <NavLink to="/groups">독서모임</NavLink>
                </nav>
                <div className="account">
                    {member ? (
                        <>
                            <span className="muted">{member.nickname}님</span>
                            <button type="button" className="link-button" onClick={handleLogout}>
                                로그아웃
                            </button>
                        </>
                    ) : (
                        <>
                            <Link to="/login">로그인</Link>
                            <Link to="/signup">회원가입</Link>
                        </>
                    )}
                </div>
            </header>
            <main className="main">
                <Outlet />
            </main>
        </div>
    );
}