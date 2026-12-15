import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import BookCover from '../components/BookCover.jsx';
import { READING_STATUS, READING_STATUS_OPTIONS } from '../constants/readingStatus.jsx';

const TABS = [{ value: '', label: '전체' }, ...READING_STATUS_OPTIONS];

export default function ShelfPage() {
    const [status, setStatus] = useState('');
    const [items, setItems] = useState(null);
    const [message, setMessage] = useState('');

    useEffect(() => {
        setItems(null);
        const params = status ? `?status=${status}` : '';
        api(`/api/v1/shelf${params}`)
            .then(setItems)
            .catch((e) => setMessage(e.message));
    }, [status]);

    async function changeStatus(itemId, newStatus) {
        try {
            const updated = await api(`/api/v1/shelf/${itemId}/status`, {
                method: 'PATCH',
                body: { status: newStatus },
            });
            setItems((prev) => prev
                .map((item) => (item.id === itemId ? updated : item))
                .filter((item) => !status || item.status === status));
        } catch (e) {
            setMessage(e.message);
        }
    }

    async function remove(itemId, title) {
        if (!window.confirm(`"${title}"을(를) 서재에서 뺄까요?`)) {
            return;
        }
        try {
            await api(`/api/v1/shelf/${itemId}`, { method: 'DELETE' });
            setItems((prev) => prev.filter((item) => item.id !== itemId));
        } catch (e) {
            setMessage(e.message);
        }
    }

    return (
        <section>
            <h1>내 서재</h1>

            <div className="tabs">
                {TABS.map((tab) => (
                    <button key={tab.value} type="button"
                            className={tab.value === status ? 'tab active' : 'tab'}
                            onClick={() => setStatus(tab.value)}>
                        {tab.label}
                    </button>
                ))}
            </div>

            {message && <p className="error">{message}</p>}

            {items === null ? (
                <p className="muted">불러오는 중...</p>
            ) : items.length === 0 ? (
                <p className="muted">
                    아직 담긴 책이 없어요. <Link to="/search">책 검색</Link>에서 책을 담아 보세요.
                </p>
            ) : (
                <ul className="book-list">
                    {items.map((item) => (
                        <li key={item.id} className="book-item">
                            <BookCover src={item.book.thumbnailUrl} title={item.book.title} />
                            <div className="book-info">
                                <Link to={`/books/${item.book.id}`}>
                                    <strong>{item.book.title}</strong>
                                </Link>
                                <span className="muted">{item.book.authors} · {item.book.publisher}</span>
                                <span className="muted small">
                                    {item.startedAt && `시작 ${item.startedAt}`}
                                    {item.finishedAt && ` · 완독 ${item.finishedAt}`}
                                </span>
                            </div>
                            <div className="book-actions">
                                <select value={item.status}
                                        onChange={(e) => changeStatus(item.id, e.target.value)}>
                                    {READING_STATUS_OPTIONS.map((option) => (
                                        <option key={option.value} value={option.value}>{option.label}</option>
                                    ))}
                                </select>
                                <button type="button" className="link-button danger"
                                        onClick={() => remove(item.id, item.book.title)}>
                                    빼기
                                </button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            {items && items.length > 0 && (
                <p className="muted small">
                    {status ? READING_STATUS[status] : '전체'} {items.length}권
                </p>
            )}
        </section>
    );
}