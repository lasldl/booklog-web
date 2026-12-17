import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import RecordForm from '../components/RecordForm.jsx';
import RecordItem from '../components/RecordItem.jsx';
import { VISIBILITY, VISIBILITY_OPTIONS } from '../constants/visibility.jsx';

const PAGE_SIZE = 20;
const TABS = [{ value: '', label: '전체' }, ...VISIBILITY_OPTIONS];

function fetchMyRecords(visibility, page) {
    const params = new URLSearchParams({ page, size: PAGE_SIZE });
    if (visibility) params.set('visibility', visibility);
    return api(`/api/v1/members/me/records?${params}`);
}

export default function MyRecordsPage() {
    const [filter, setFilter] = useState('');

    return (
        <section>
            <h1>내 기록</h1>

            <div className="tabs">
                {TABS.map((tab) => (
                    <button key={tab.value} type="button"
                            className={tab.value === filter ? 'tab active' : 'tab'}
                            onClick={() => setFilter(tab.value)}>
                        {tab.label}
                    </button>
                ))}
            </div>

            <RecordList key={filter} visibility={filter} />
        </section>
    );
}

function RecordList({ visibility }) {
    const [records, setRecords] = useState(null);
    const [page, setPage] = useState(1);
    const [hasNext, setHasNext] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [message, setMessage] = useState('');

    useEffect(() => {
        let ignore = false;
        fetchMyRecords(visibility, 1)
            .then((result) => {
                if (ignore) return;
                setRecords(result.content);
                setHasNext(result.hasNext);
            })
            .catch((e) => {
                if (!ignore) setMessage(e.message);
            });
        return () => {
            ignore = true;
        };
    }, [visibility]);

    async function loadMore() {
        setLoadingMore(true);
        try {
            const result = await fetchMyRecords(visibility, page + 1);
            setRecords((prev) => {
                const ids = new Set(prev.map((record) => record.id));
                return [...prev, ...result.content.filter((record) => !ids.has(record.id))];
            });
            setPage(result.page);
            setHasNext(result.hasNext);
        } catch (e) {
            setMessage(e.message);
        } finally {
            setLoadingMore(false);
        }
    }

    function handleUpdated(updated) {
        setRecords((prev) => prev
            .map((record) => (record.id === updated.id ? updated : record))
            .filter((record) => !visibility || record.visibility === visibility));
        setEditingId(null);
    }

    async function remove(record) {
        if (!window.confirm(`"${record.bookTitle}"에 남긴 기록을 삭제할까요?`)) {
            return;
        }
        try {
            await api(`/api/v1/records/${record.id}`, { method: 'DELETE' });
            setRecords((prev) => prev.filter((r) => r.id !== record.id));
        } catch (e) {
            setMessage(e.message);
        }
    }

    if (records === null) {
        return message ? <p className="error">{message}</p> : <p className="muted">불러오는 중...</p>;
    }
    if (records.length === 0) {
        return visibility ? (
            <p className="muted">{VISIBILITY[visibility]} 기록이 없어요.</p>
        ) : (
            <p className="muted">
                아직 남긴 기록이 없어요. <Link to="/shelf">내 서재</Link>에서 책을 골라 기록을 남겨 보세요.
            </p>
        );
    }

    return (
        <>
            {message && <p className="error">{message}</p>}
            <ul className="record-list">
                {records.map((record) =>
                    record.id === editingId ? (
                        <li key={record.id} className="record-item">
                            <p className="record-meta">
                                <Link to={`/books/${record.bookId}`}><strong>{record.bookTitle}</strong></Link>
                                <span className="muted small">수정 중</span>
                            </p>
                            <RecordForm record={record}
                                        onSaved={handleUpdated}
                                        onCancel={() => setEditingId(null)} />
                        </li>
                    ) : (
                        <RecordItem key={record.id} record={record} showBook
                                    onEdit={() => setEditingId(record.id)}
                                    onDelete={() => remove(record)} />
                    ),
                )}
            </ul>
            {hasNext && (
                <button type="button" className="button secondary" disabled={loadingMore} onClick={loadMore}>
                    {loadingMore ? '불러오는 중...' : '더 보기'}
                </button>
            )}
        </>
    );
}