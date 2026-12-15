import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../api/client.js';

export default function SignupPage() {
    const navigate = useNavigate();

    const [form, setForm] = useState({ loginId: '', password: '', nickname: '' });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    function update(field) {
        return (e) => setForm({ ...form, [field]: e.target.value });
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setError('');
        setSubmitting(true);
        try {
            await api('/api/v1/auth/signup', { method: 'POST', body: form, auth: false });
            navigate('/login', { state: { signedUp: true } });
        } catch (e) {
            setError(e.message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <section className="form-page">
            <h1>회원가입</h1>
            <form onSubmit={handleSubmit} className="form">
                <label>
                    아이디
                    <input value={form.loginId} onChange={update('loginId')}
                           placeholder="영문 소문자와 숫자 4~20자" required />
                </label>
                <label>
                    비밀번호
                    <input type="password" value={form.password} onChange={update('password')}
                           placeholder="8자 이상" required />
                </label>
                <label>
                    닉네임
                    <input value={form.nickname} onChange={update('nickname')} required />
                </label>
                {error && <p className="error">{error}</p>}
                <button type="submit" className="button" disabled={submitting}>
                    {submitting ? '가입 중...' : '가입하기'}
                </button>
            </form>
            <p className="muted">
                이미 계정이 있나요? <Link to="/login">로그인</Link>
            </p>
        </section>
    );
}