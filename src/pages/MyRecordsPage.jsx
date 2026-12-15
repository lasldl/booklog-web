import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import RecordForm from '../components/RecordForm.jsx';
import RecordItem from '../components/RecordItem.jsx';
import { VISIBILITY, VISIBILITY_OPTIONS } from '../constants/visibility.jsx';

const TABS = [{ value: '', label: '전체' }, ...VISIBILITY_OPTIONS];

export default function MyRecordsPage() {
    const [records, setRecords] = useState(null);
    const [filter, setFilter] = useState('');
    const [editingId, setEditingId] = useState(null);
    const [message, setMessage] = useState('');

    useEffect(() => {
        let ignore = false;
        api('/api/v1/members/me/records')
            .then((data) => {
                if (!ignore) setRecords(data);
            })
            .catch((e) => {
                if (!ignore) setMessage(e.message);
            });
        return () => {
            ignore = true;
        };
    }, []);

    function handleUpdated(updated) {
        setRecords((prev) => prev.map((record) => (record.id === updated.id ? updated : record)));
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

    const visibleRecords = records?.filter((record) => !filter || record.visibility === filter);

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

            {message && <p className="error">{message}</p>}

            {records === null ? (
                <p className="muted">불러오는 중...</p>
            ) : records.length === 0 ? (
                <p className="muted">
                    아직 남긴 기록이 없어요. <Link to="/shelf">내 서재</Link>에서 책을 골라 기록을 남겨 보세요.
                </p>
            ) : visibleRecords.length === 0 ? (
                <p className="muted">{VISIBILITY[filter]} 기록이 없어요.</p>
            ) : (
                <ul className="record-list">
                    {visibleRecords.map((record) =>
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
            )}

            {records && records.length > 0 && (
                <p className="muted small">
                    {filter ? VISIBILITY[filter] : '전체'} {visibleRecords.length}개
                </p>
            )}
        </section>
    );
}