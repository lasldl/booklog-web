import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '../auth/AuthContext.jsx';
import { takeNaverLogin } from '../auth/naver.js';

export default function NaverCallbackPage() {
    const { loginWithNaver } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [error, setError] = useState('');
    const started = useRef(false);

    useEffect(() => {
        // code는 한 번만 쓸 수 있다. 개발 모드(StrictMode)에서 effect가 두 번 실행돼도 한 번만 요청한다.
        if (started.current) return;
        started.current = true;

        const code = searchParams.get('code');
        const state = searchParams.get('state');
        const saved = takeNaverLogin();

        if (searchParams.get('error')) {
            setError('네이버 로그인을 취소했어요.');
            return;
        }
        if (!code || !saved || saved.state !== state) {
            setError('로그인 요청이 올바르지 않아요. 처음부터 다시 시도해 주세요.');
            return;
        }

        loginWithNaver(code, state)
            .then(() => navigate(saved.from ?? '/', { replace: true }))
            .catch((e) => setError(e.message));
    }, [searchParams, loginWithNaver, navigate]);

    return (
        <section className="form-page">
            <h1>네이버 로그인</h1>
            {error ? (
                <>
                    <p className="error">{error}</p>
                    <p><Link to="/login">로그인 화면으로 돌아가기</Link></p>
                </>
            ) : (
                <p className="muted">로그인하는 중...</p>
            )}
        </section>
    );
}