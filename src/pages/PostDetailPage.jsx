import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../api/client.js';
import PostForm from '../components/PostForm.jsx';
import { POST_CATEGORY } from '../constants/postCategory.jsx';

function formatDateTime(value) {
    return value.slice(0, 16).replace('T', ' ');
}

export default function PostDetailPage() {
    const { groupId, postId } = useParams();
    return <PostDetail key={`${groupId}-${postId}`} groupId={groupId} postId={postId} />;
}

function PostDetail({ groupId, postId }) {
    const navigate = useNavigate();

    const [post, setPost] = useState(null);
    const [loadError, setLoadError] = useState('');
    const [editing, setEditing] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        let ignore = false;
        api(`/api/v1/groups/${groupId}/posts/${postId}`)
            .then((data) => {
                if (!ignore) setPost(data);
            })
            .catch((e) => {
                if (ignore) return;
                if (e.status === 403) setLoadError('모임에 참여 중인 멤버만 볼 수 있어요.');
                else if (e.status === 404) setLoadError('글을 찾을 수 없어요.');
                else setLoadError(e.message);
            });
        return () => {
            ignore = true;
        };
    }, [groupId, postId]);

    function handleUpdated(updated) {
        setPost(updated);
        setEditing(false);
    }

    async function remove() {
        if (!window.confirm('이 글을 삭제할까요? 댓글도 함께 삭제돼요.')) return;
        try {
            await api(`/api/v1/groups/${groupId}/posts/${postId}`, { method: 'DELETE' });
            navigate(`/groups/${groupId}`, { replace: true });
        } catch (e) {
            setMessage(e.message);
        }
    }

    function handleCommentAdded(comment) {
        setPost((prev) => ({ ...prev, comments: [...prev.comments, comment] }));
    }

    async function removeComment(comment) {
        if (!window.confirm('댓글을 삭제할까요?')) return;
        try {
            await api(`/api/v1/groups/${groupId}/posts/${postId}/comments/${comment.id}`, { method: 'DELETE' });
            setPost((prev) => ({ ...prev, comments: prev.comments.filter((c) => c.id !== comment.id) }));
        } catch (e) {
            setMessage(e.message);
        }
    }

    if (loadError) {
        return (
            <section>
                <p className="error">{loadError}</p>
                <Link to={`/groups/${groupId}`}>모임으로 돌아가기</Link>
            </section>
        );
    }
    if (!post) {
        return <p className="muted">불러오는 중...</p>;
    }

    const edited = post.updatedAt !== post.createdAt;

    return (
        <section>
            <Link to={`/groups/${groupId}`} className="small">← 모임으로 돌아가기</Link>

            {editing ? (
                <div className="post-header">
                    <PostForm groupId={groupId} post={post} canWriteNotice={post.canWriteNotice}
                              onSaved={handleUpdated} onCancel={() => setEditing(false)} />
                </div>
            ) : (
                <>
                    <div className="post-header">
                        <div className="post-row">
                            {post.pinned && <span className="pin-badge">고정</span>}
                            <span className={`category-badge category-${post.category}`}>
                                {POST_CATEGORY[post.category]}
                            </span>
                        </div>
                        <h1>{post.title}</h1>
                        <p className="muted small">
                            {post.authorNickname} · {formatDateTime(post.createdAt)}
                            {edited && ' (수정됨)'}
                        </p>
                    </div>
                    <p className="post-content">{post.content}</p>

                    {(post.editable || post.deletable) && (
                        <div className="group-actions">
                            {post.editable && (
                                <button type="button" className="button secondary" onClick={() => setEditing(true)}>
                                    수정
                                </button>
                            )}
                            {post.deletable && (
                                <button type="button" className="link-button danger" onClick={remove}>
                                    삭제
                                </button>
                            )}
                        </div>
                    )}
                </>
            )}

            {message && <p className="error">{message}</p>}

            <h2 className="section-title">댓글 ({post.comments.length})</h2>
            <CommentForm groupId={groupId} postId={postId} onAdded={handleCommentAdded} />

            {post.comments.length === 0 ? (
                <p className="muted">첫 댓글을 남겨 보세요.</p>
            ) : (
                <ul className="record-list">
                    {post.comments.map((comment) => (
                        <li key={comment.id} className="record-item">
                            <div className="record-meta">
                                <strong>{comment.authorNickname}</strong>
                                <span className="muted small">{formatDateTime(comment.createdAt)}</span>
                                {comment.deletable && (
                                    <span className="record-actions">
                                        <button type="button" className="link-button danger"
                                                onClick={() => removeComment(comment)}>
                                            삭제
                                        </button>
                                    </span>
                                )}
                            </div>
                            <p className="record-content">{comment.content}</p>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

function CommentForm({ groupId, postId, onAdded }) {
    const [content, setContent] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();
        if (!content.trim()) return;
        setError('');
        setSubmitting(true);
        try {
            const comment = await api(`/api/v1/groups/${groupId}/posts/${postId}/comments`, {
                method: 'POST',
                body: { content: content.trim() },
            });
            setContent('');
            onAdded(comment);
        } catch (e) {
            setError(e.message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <>
            <form onSubmit={handleSubmit} className="comment-form">
                <textarea value={content} onChange={(e) => setContent(e.target.value)}
                          rows={2} maxLength={1000} placeholder="댓글을 남겨 보세요" />
                <button type="submit" className="button" disabled={submitting || !content.trim()}>
                    등록
                </button>
            </form>
            {error && <p className="error">{error}</p>}
        </>
    );
}