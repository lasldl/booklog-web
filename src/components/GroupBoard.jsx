import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import { POST_CATEGORY, POST_CATEGORY_OPTIONS } from '../constants/postCategory.jsx';
import PostForm from './PostForm.jsx';

const PAGE_SIZE = 10;
const TABS = [{ value: '', label: '전체' }, ...POST_CATEGORY_OPTIONS];

function fetchPosts(groupId, category, page) {
    const params = new URLSearchParams({ page, size: PAGE_SIZE });
    if (category) params.set('category', category);
    return api(`/api/v1/groups/${groupId}/posts?${params}`);
}

export default function GroupBoard({ groupId, isLeader }) {
    // version이나 category가 바뀌면 PostList가 새로 만들어지며 1페이지부터 다시 불러온다.
    const [version, setVersion] = useState(0);
    const [category, setCategory] = useState('');
    const [writing, setWriting] = useState(false);
    const [notice, setNotice] = useState('');

    function startWriting() {
        setWriting(true);
        setNotice('');
    }

    function handleCreated() {
        setWriting(false);
        setNotice('글을 올렸어요.');
        setVersion((v) => v + 1);
    }

    return (
        <>
            <div className="page-header">
                <h2 className="section-title">모임 게시판</h2>
                {!writing && (
                    <button type="button" className="button" onClick={startWriting}>글쓰기</button>
                )}
            </div>

            {writing && (
                <PostForm groupId={groupId} canWriteNotice={isLeader}
                          onSaved={handleCreated} onCancel={() => setWriting(false)} />
            )}
            {notice && <p className="notice">{notice}</p>}

            <div className="tabs">
                {TABS.map((tab) => (
                    <button key={tab.value} type="button"
                            className={tab.value === category ? 'tab active' : 'tab'}
                            onClick={() => setCategory(tab.value)}>
                        {tab.label}
                    </button>
                ))}
            </div>

            <PostList key={`${version}-${category}`} groupId={groupId} category={category}
                      isLeader={isLeader} onPinChanged={() => setVersion((v) => v + 1)} />
        </>
    );
}

function PostList({ groupId, category, isLeader, onPinChanged }) {
    const [posts, setPosts] = useState(null);
    const [page, setPage] = useState(1);
    const [hasNext, setHasNext] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [busyId, setBusyId] = useState(null);
    const [message, setMessage] = useState('');

    useEffect(() => {
        let ignore = false;
        fetchPosts(groupId, category, 1)
            .then((result) => {
                if (ignore) return;
                setPosts(result.content);
                setHasNext(result.hasNext);
            })
            .catch((e) => {
                if (!ignore) setMessage(e.message);
            });
        return () => {
            ignore = true;
        };
    }, [groupId, category]);

    async function loadMore() {
        setLoadingMore(true);
        try {
            const result = await fetchPosts(groupId, category, page + 1);
            setPosts((prev) => {
                const ids = new Set(prev.map((post) => post.id));
                return [...prev, ...result.content.filter((post) => !ids.has(post.id))];
            });
            setPage(result.page);
            setHasNext(result.hasNext);
        } catch (e) {
            setMessage(e.message);
        } finally {
            setLoadingMore(false);
        }
    }

    async function togglePin(post) {
        setBusyId(post.id);
        setMessage('');
        try {
            await api(`/api/v1/groups/${groupId}/posts/${post.id}/pin`, {
                method: 'PATCH',
                body: { pinned: !post.pinned },
            });
            onPinChanged();
        } catch (e) {
            setMessage(e.message);
            setBusyId(null);
        }
    }

    if (posts === null) {
        return message ? <p className="error">{message}</p> : <p className="muted">불러오는 중...</p>;
    }
    if (posts.length === 0) {
        return (
            <p className="muted">
                {category ? `${POST_CATEGORY[category]} 글이 아직 없어요.` : '아직 글이 없어요. 첫 글을 올려 보세요.'}
            </p>
        );
    }

    return (
        <>
            {message && <p className="error">{message}</p>}
            <ul className="application-list">
                {posts.map((post) => (
                    <li key={post.id} className={post.pinned ? 'post-item pinned' : 'post-item'}>
                        <div className="post-row">
                            {post.pinned && <span className="pin-badge">고정</span>}
                            <span className={`category-badge category-${post.category}`}>
                                {POST_CATEGORY[post.category]}
                            </span>
                            <Link to={`/groups/${groupId}/posts/${post.id}`} className="post-title">
                                {post.title}
                            </Link>
                            {post.commentCount > 0 && <span className="comment-count">[{post.commentCount}]</span>}
                            <span className="muted small">
                                {post.authorNickname} · {post.createdAt.slice(0, 10)}
                            </span>
                            {isLeader && post.category === 'NOTICE' && (
                                <button type="button" className="link-button small" disabled={busyId === post.id}
                                        onClick={() => togglePin(post)}>
                                    {post.pinned ? '고정 해제' : '고정'}
                                </button>
                            )}
                        </div>
                        <Link to={`/groups/${groupId}/posts/${post.id}`} className="post-preview">
                            {post.contentPreview}
                        </Link>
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