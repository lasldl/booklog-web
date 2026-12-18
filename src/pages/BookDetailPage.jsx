import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';
import BookCover from '../components/BookCover.jsx';
import BookGroups from '../components/BookGroups.jsx';
import RecordForm from '../components/RecordForm.jsx';
import RecordItem from '../components/RecordItem.jsx';

const PAGE_SIZE = 10;
const SORTS = [
    { value: 'LATEST', label: '최신순' },
    { value: 'LIKES', label: '좋아요순' },
];

function fetchRecords(bookId, sort, page) {
    const params = new URLSearchParams({ sort, page, size: PAGE_SIZE });
    return api(`/api/v1/books/${bookId}/records?${params}`, { auth: false });
}

function fetchLikedIds(records) {
    if (records.length === 0) return Promise.resolve([]);
    const ids = records.map((record) => record.id).join(',');
    return api(`/api/v1/members/me/likes?recordIds=${ids}`).catch(() => []);
}

export default function BookDetailPage() {
    const { bookId } = useParams();
    return <BookDetail key={bookId} bookId={bookId} />;
}

function BookDetail({ bookId }) {
    const { member, loading: authLoading } = useAuth();

    const [book, setBook] = useState(null);
    const [bookError, setBookError] = useState('');
    const [onShelf, setOnShelf] = useState(false);
    const [sort, setSort] = useState('LATEST');
    const [version, setVersion] = useState(0);
    const [message, setMessage] = useState('');
    const [notice, setNotice] = useState('');

    useEffect(() => {
        let ignore = false;
        api(`/api/v1/books/${bookId}`, { auth: false })
            .then((data) => {
                if (!ignore) setBook(data);
            })
            .catch((e) => {
                if (!ignore) setBookError(e.status === 404 ? '책을 찾을 수 없어요.' : e.message);
            });
        return () => {
            ignore = true;
        };
    }, [bookId]);

    useEffect(() => {
        if (!member) return;
        let ignore = false;
        api('/api/v1/shelf/books')
            .then((books) => {
                if (!ignore) setOnShelf(books.some((b) => b.bookId === Number(bookId)));
            })
            .catch(() => {});
        return () => {
            ignore = true;
        };
    }, [member, bookId]);

    async function addToShelf() {
        try {
            await api('/api/v1/shelf', {
                method: 'POST',
                body: { isbn: book.isbn, status: 'WANT_TO_READ' },
            });
            setOnShelf(true);
        } catch (e) {
            if (e.code === 'ALREADY_ON_SHELF') {
                setOnShelf(true);
            } else {
                setMessage(e.message);
            }
        }
    }

    function handleCreated(record) {
        if (record.visibility === 'PUBLIC') {
            setNotice('기록을 남겼어요.');
            setVersion((v) => v + 1);
        } else {
            setNotice('비공개 기록으로 저장했어요. 내 기록에서 볼 수 있어요.');
        }
    }

    if (bookError) {
        return (
            <section>
                <p className="error">{bookError}</p>
                <Link to="/shelf">내 서재로 돌아가기</Link>
            </section>
        );
    }
    if (!book) {
        return <p className="muted">불러오는 중...</p>;
    }

    return (
        <section>
            <div className="book-detail">
                <BookCover src={book.thumbnailUrl} title={book.title} size="lg" />
                <div className="book-info">
                    <h1>{book.title}</h1>
                    <span className="muted">{book.authors}</span>
                    <span className="muted">
                        {book.publisher}
                        {book.publishedDate && ` · ${book.publishedDate}`}
                    </span>
                    <span className="muted small">ISBN {book.isbn}</span>
                </div>
            </div>

            <BookGroups bookId={bookId} canCreate={Boolean(member && onShelf)} />

            <h2 className="section-title">기록 남기기</h2>
            {authLoading ? null : !member ? (
                <p className="muted">
                    <Link to="/login" state={{ from: `/books/${bookId}` }}>로그인</Link>하면
                    이 책에 기록을 남기고 좋아요를 누를 수 있어요.
                </p>
            ) : onShelf ? (
                <RecordForm bookId={book.id} onSaved={handleCreated} />
            ) : (
                <p className="notice">
                    서재에 담은 책에만 기록을 남길 수 있어요.{' '}
                    <button type="button" className="link-button" onClick={addToShelf}>
                        읽을 책으로 담기
                    </button>
                </p>
            )}
            {notice && <p className="notice">{notice}</p>}
            {message && <p className="error">{message}</p>}

            <div className="page-header">
                <h2 className="section-title">공개 기록</h2>
                <div className="tabs">
                    {SORTS.map((option) => (
                        <button key={option.value} type="button"
                                className={option.value === sort ? 'tab active' : 'tab'}
                                onClick={() => setSort(option.value)}>
                            {option.label}
                        </button>
                    ))}
                </div>
            </div>

            {!authLoading && (
                <PublicRecords key={`${sort}-${version}-${member?.id ?? 'guest'}`}
                               bookId={bookId} sort={sort} member={member} />
            )}
        </section>
    );
}

function PublicRecords({ bookId, sort, member }) {
    const [records, setRecords] = useState(null);
    const [likedIds, setLikedIds] = useState(new Set());
    const [page, setPage] = useState(1);
    const [hasNext, setHasNext] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [busyId, setBusyId] = useState(null);
    const [message, setMessage] = useState('');

    useEffect(() => {
        let ignore = false;
        fetchRecords(bookId, sort, 1)
            .then(async (result) => {
                const liked = member ? await fetchLikedIds(result.content) : [];
                if (ignore) return;
                setRecords(result.content);
                setHasNext(result.hasNext);
                setLikedIds(new Set(liked));
            })
            .catch((e) => {
                if (!ignore) setMessage(e.message);
            });
        return () => {
            ignore = true;
        };
    }, [bookId, sort, member]);

    async function loadMore() {
        setLoadingMore(true);
        try {
            const result = await fetchRecords(bookId, sort, page + 1);
            const liked = member ? await fetchLikedIds(result.content) : [];
            setRecords((prev) => {
                const ids = new Set(prev.map((record) => record.id));
                return [...prev, ...result.content.filter((record) => !ids.has(record.id))];
            });
            setLikedIds((prev) => new Set([...prev, ...liked]));
            setPage(result.page);
            setHasNext(result.hasNext);
        } catch (e) {
            setMessage(e.message);
        } finally {
            setLoadingMore(false);
        }
    }

    async function toggleLike(record) {
        const liked = likedIds.has(record.id);
        setBusyId(record.id);
        setMessage('');
        try {
            const result = await api(`/api/v1/records/${record.id}/likes`, {
                method: liked ? 'DELETE' : 'POST',
            });
            setRecords((prev) => prev.map((r) => (
                r.id === record.id ? { ...r, likeCount: result.likeCount } : r
            )));
            setLikedIds((prev) => {
                const next = new Set(prev);
                if (result.liked) next.add(record.id);
                else next.delete(record.id);
                return next;
            });
        } catch (e) {
            setMessage(e.message);
        } finally {
            setBusyId(null);
        }
    }

    if (records === null) {
        return message ? <p className="error">{message}</p> : <p className="muted">불러오는 중...</p>;
    }
    if (records.length === 0) {
        return <p className="muted">아직 공개된 기록이 없어요. 첫 기록을 남겨 보세요.</p>;
    }

    return (
        <>
            {message && <p className="error">{message}</p>}
            <ul className="record-list">
                {records.map((record) => {
                    const canLike = Boolean(member) && record.writerId !== member.id;
                    return (
                        <RecordItem key={record.id} record={record}
                                    liked={likedIds.has(record.id)}
                                    likeBusy={busyId === record.id}
                                    onToggleLike={canLike ? () => toggleLike(record) : undefined} />
                    );
                })}
            </ul>
            {hasNext && (
                <button type="button" className="button secondary" disabled={loadingMore} onClick={loadMore}>
                    {loadingMore ? '불러오는 중...' : '더 보기'}
                </button>
            )}
        </>
    );
}