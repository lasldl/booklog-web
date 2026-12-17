import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';
import GroupCard from '../components/GroupCard.jsx';
import { APPLICATION_STATUS } from '../constants/groupStatus.jsx';

const PAGE_SIZE = 10;

const TABS = [
    { value: 'RECRUITING', label: '모집 중' },
    { value: 'CLOSED', label: '마감' },
    { value: '', label: '전체' },
];
const MY_TAB = { value: 'MINE', label: '내 모임' };

function fetchGroups(status, bookId, page) {
    const params = new URLSearchParams({ page, size: PAGE_SIZE });
    if (status) params.set('status', status);
    if (bookId) params.set('bookId', bookId);
    return api(`/api/v1/groups?${params}`, { auth: false });
}

export default function GroupsPage() {
    const { member } = useAuth();
    const [searchParams] = useSearchParams();
    const bookId = searchParams.get('bookId');
    const [tab, setTab] = useState('RECRUITING');

    const tabs = member ? [...TABS, MY_TAB] : TABS;
    const activeTab = tab === 'MINE' && !member ? 'RECRUITING' : tab;
    const createPath = bookId ? `/groups/new?bookId=${bookId}` : '/groups/new';

    return (
        <section>
            <div className="page-header">
                <h1>독서모임</h1>
                {member && <Link to={createPath} className="button">모임 만들기</Link>}
            </div>

            {bookId && activeTab !== 'MINE' && (
                <p className="notice">
                    선택한 책의 모임만 보고 있어요. <Link to="/groups">전체 모임 보기</Link>
                </p>
            )}

            <div className="tabs">
                {tabs.map((t) => (
                    <button key={t.value} type="button"
                            className={t.value === activeTab ? 'tab active' : 'tab'}
                            onClick={() => setTab(t.value)}>
                        {t.label}
                    </button>
                ))}
            </div>

            {activeTab === 'MINE' ? (
                <MyGroupList />
            ) : (
                <GroupList key={`${activeTab}-${bookId}`} status={activeTab} bookId={bookId} />
            )}
        </section>
    );
}

function GroupList({ status, bookId }) {
    const [groups, setGroups] = useState(null);
    const [page, setPage] = useState(1);
    const [hasNext, setHasNext] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        let ignore = false;
        fetchGroups(status, bookId, 1)
            .then((result) => {
                if (ignore) return;
                setGroups(result.content);
                setHasNext(result.hasNext);
            })
            .catch((e) => {
                if (!ignore) setMessage(e.message);
            });
        return () => {
            ignore = true;
        };
    }, [status, bookId]);

    async function loadMore() {
        setLoadingMore(true);
        try {
            const result = await fetchGroups(status, bookId, page + 1);
            setGroups((prev) => {
                const ids = new Set(prev.map((group) => group.id));
                return [...prev, ...result.content.filter((group) => !ids.has(group.id))];
            });
            setPage(result.page);
            setHasNext(result.hasNext);
        } catch (e) {
            setMessage(e.message);
        } finally {
            setLoadingMore(false);
        }
    }

    if (message) return <p className="error">{message}</p>;
    if (groups === null) return <p className="muted">불러오는 중...</p>;
    if (groups.length === 0) return <p className="muted">아직 모임이 없어요. 첫 모임을 만들어 보세요.</p>;

    return (
        <>
            <ul className="book-list">
                {groups.map((group) => <GroupCard key={group.id} group={group} />)}
            </ul>
            {hasNext && (
                <button type="button" className="button secondary" disabled={loadingMore}
                        onClick={loadMore}>
                    {loadingMore ? '불러오는 중...' : '더 보기'}
                </button>
            )}
        </>
    );
}

function MyGroupList() {
    const [items, setItems] = useState(null);
    const [page, setPage] = useState(1);
    const [hasNext, setHasNext] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        let ignore = false;
        fetchMyGroups(1)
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
    }, []);

    async function loadMore() {
        setLoadingMore(true);
        try {
            const result = await fetchMyGroups(page + 1);
            setItems((prev) => {
                const ids = new Set(prev.map((item) => item.group.id));
                return [...prev, ...result.content.filter((item) => !ids.has(item.group.id))];
            });
            setPage(result.page);
            setHasNext(result.hasNext);
        } catch (e) {
            setMessage(e.message);
        } finally {
            setLoadingMore(false);
        }
    }

    if (items === null) {
        return message ? <p className="error">{message}</p> : <p className="muted">불러오는 중...</p>;
    }
    if (items.length === 0) return <p className="muted">아직 참여하거나 신청한 모임이 없어요.</p>;

    return (
        <>
            {message && <p className="error">{message}</p>}
            <ul className="book-list">
                {items.map(({ group, leader, myStatus }) => (
                    <GroupCard key={group.id} group={group}>
                        <span className="badge">{leader ? '모임장' : APPLICATION_STATUS[myStatus]}</span>
                    </GroupCard>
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

function fetchMyGroups(page) {
    const params = new URLSearchParams({ page, size: PAGE_SIZE });
    return api(`/api/v1/members/me/groups?${params}`);
}