import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { api } from '../api/client.js';

export default function CreateGroupPage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const [shelf, setShelf] = useState(null);
    const [bookId, setBookId] = useState(searchParams.get('bookId') ?? '');
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [capacity, setCapacity] = useState(4);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        let ignore = false;
        api('/api/v1/shelf')
            .then((items) => {
                if (!ignore) setShelf(items);
            })
            .catch((e) => {
                if (!ignore) setError(e.message);
            });
        return () => {
            ignore = true;
        };
    }, []);

    async function handleSubmit(event) {
        event.preventDefault();
        if (!bookId) {
            setError('함께 읽을 책을 골라 주세요.');
            return;
        }
        setError('');
        setSubmitting(true);
        try {
            const group = await api('/api/v1/groups', {
                method: 'POST',
                body: {
                    bookId: Number(bookId),
                    title: title.trim(),
                    description: description.trim() || null,
                    capacity: Number(capacity),
                },
            });
            navigate(`/groups/${group.id}`);
        } catch (e) {
            setError(e.message);
            setSubmitting(false);
        }
    }

    if (shelf === null) {
        return error ? <p className="error">{error}</p> : <p className="muted">불러오는 중...</p>;
    }
    if (shelf.length === 0) {
        return (
            <section className="form-page">
                <h1>모임 만들기</h1>
                <p className="muted">
                    모임은 내 서재에 있는 책으로만 만들 수 있어요. <Link to="/search">책 검색</Link>에서 먼저 책을 담아 주세요.
                </p>
            </section>
        );
    }

    return (
        <section className="form-page">
            <h1>모임 만들기</h1>
            <form onSubmit={handleSubmit} className="form">
                <label>
                    함께 읽을 책
                    <select value={bookId} onChange={(e) => setBookId(e.target.value)}>
                        <option value="">내 서재에서 고르세요</option>
                        {shelf.map((item) => (
                            <option key={item.book.id} value={item.book.id}>{item.book.title}</option>
                        ))}
                    </select>
                </label>
                <label>
                    모임 이름
                    <input value={title} onChange={(e) => setTitle(e.target.value)}
                           maxLength={100} required />
                </label>
                <label>
                    소개 (선택)
                    <textarea value={description} onChange={(e) => setDescription(e.target.value)}
                              rows={4} maxLength={1000}
                              placeholder="언제, 어떻게 읽을지 적어 주세요" />
                </label>
                <label>
                    정원 (모임장 포함, 2~20명)
                    <input type="number" value={capacity} onChange={(e) => setCapacity(e.target.value)}
                           min={2} max={20} required />
                </label>

                {error && <p className="error">{error}</p>}
                <div className="form-buttons">
                    <button type="button" className="button secondary" onClick={() => navigate(-1)}
                            disabled={submitting}>
                        취소
                    </button>
                    <button type="submit" className="button" disabled={submitting}>
                        {submitting ? '만드는 중...' : '모임 만들기'}
                    </button>
                </div>
            </form>
        </section>
    );
}