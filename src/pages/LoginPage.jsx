import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext.jsx';

export default function LoginPage() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const [loginId, setLoginId] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const signedUp = location.state?.signedUp;
    const from = location.state?.from ?? '/';

    async function handleSubmit(event) {
        event.preventDefault();
        setError('');
        setSubmitting(true);
        try {
            await login(loginId, password);
            navigate(from, { replace: true });
        } catch (e) {
            setError(e.message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <section className="form-page">
            <h1>로그인</h1>
            {signedUp && <p className="notice">회원가입이 완료됐어요. 로그인해 주세요.</p>}
            <form onSubmit={handleSubmit} className="form">
                <label>
                    아이디
                    <input value={loginId} onChange={(e) => setLoginId(e.target.value)} required />
                </label>
                <label>
                    비밀번호
                    <input type="password" value={password}
                           onChange={(e) => setPassword(e.target.value)} required />
                </label>
                {error && <p className="error">{error}</p>}
                <button type="submit" className="button" disabled={submitting}>
                    {submitting ? '로그인 중...' : '로그인'}
                </button>
            </form>
            <p className="muted">
                계정이 없나요? <Link to="/signup">회원가입</Link>
            </p>
        </section>
    );
}