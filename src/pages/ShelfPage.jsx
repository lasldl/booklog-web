import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import BookCover from '../components/BookCover.jsx';
import { READING_STATUS, READING_STATUS_OPTIONS } from '../constants/readingStatus.jsx';

const PAGE_SIZE = 20;
const TABS = [{ value: '', label: '전체' }, ...READING_STATUS_OPTIONS];

function fetchShelf(status, page) {
    const params = new URLSearchParams({ page, size: PAGE_SIZE });
    if (status) params.set('status', status);
    return api(`/api/v1/shelf?${params}`);
}

export default function ShelfPage() {
    const [status, setStatus] = useState('');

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

            <ShelfList key={status} status={status} />
        </section>
    );
}

function ShelfList({ status }) {
    const [items, setItems] = useState(null);
    const [page, setPage] = useState(1);
    const [hasNext, setHasNext] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        let ignore = false;
        fetchShelf(status, 1)
            .then((result) => {
                if (ignore) return;
                setItems(result.content);
                setHasNext(result.hasNext);
            })
            .catch((e) => {
                if (!ignore) setMessage(e.message);
            });
        return () => {
            ignore = true;
        };
    }, [status]);

    async function loadMore() {
        setLoadingMore(true);
        try {
            const result = await fetchShelf(status, page + 1);
            setItems((prev) => {
                const ids = new Set(prev.map((item) => item.id));
                return [...prev, ...result.content.filter((item) => !ids.has(item.id))];
            });
            setPage(result.page);
            setHasNext(result.hasNext);
        } catch (e) {
            setMessage(e.message);
        } finally {
            setLoadingMore(false);
        }
    }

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

    if (items === null) {
        return message ? <p className="error">{message}</p> : <p className="muted">불러오는 중...</p>;
    }
    if (items.length === 0) {
        return status ? (
            <p className="muted">{READING_STATUS[status]} 책이 없어요.</p>
        ) : (
            <p className="muted">
                아직 담긴 책이 없어요. <Link to="/search">책 검색</Link>에서 책을 담아 보세요.
            </p>
        );
    }

    return (
        <>
            {message && <p className="error">{message}</p>}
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
            {hasNext && (
                <button type="button" className="button secondary" disabled={loadingMore} onClick={loadMore}>
                    {loadingMore ? '불러오는 중...' : '더 보기'}
                </button>
            )}
        </>
    );
}