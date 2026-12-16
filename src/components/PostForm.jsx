import { useState } from 'react';
import { api } from '../api/client.js';
import { POST_CATEGORY_OPTIONS } from '../constants/postCategory.jsx';

const MAX_LENGTH = 5000;

/**
 * post가 있으면 수정 폼, 없으면 새 글 작성 폼이다.
 * canWriteNotice가 true일 때만 말머리 목록에 "공지"가 나온다.
 */
export default function PostForm({ groupId, post, canWriteNotice = false, onSaved, onCancel }) {
    const isEdit = Boolean(post);
    const categoryOptions = POST_CATEGORY_OPTIONS.filter(
        (option) => option.value !== 'NOTICE' || canWriteNotice,
    );

    const [category, setCategory] = useState(post?.category ?? 'FREE');
    const [title, setTitle] = useState(post?.title ?? '');
    const [content, setContent] = useState(post?.content ?? '');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();
        if (!title.trim() || !content.trim()) {
            setError('제목과 내용을 입력해 주세요.');
            return;
        }
        setError('');
        setSubmitting(true);

        const body = { category, title: title.trim(), content: content.trim() };
        try {
            const saved = isEdit
                ? await api(`/api/v1/groups/${groupId}/posts/${post.id}`, { method: 'PATCH', body })
                : await api(`/api/v1/groups/${groupId}/posts`, { method: 'POST', body });
            onSaved(saved);
        } catch (e) {
            setError(e.message);
            setSubmitting(false);
        }
    }

    return (
        <form onSubmit={handleSubmit} className="form">
            <div className="form-row">
                <label className="category-field">
                    말머리
                    <select value={category} onChange={(e) => setCategory(e.target.value)}>
                        {categoryOptions.map((option) => (
                            <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                    </select>
                </label>
                <label>
                    제목
                    <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} />
                </label>
            </div>
            {isEdit && post.pinned && category !== 'NOTICE' && (
                <p className="muted small">공지가 아닌 말머리로 바꾸면 고정이 풀려요.</p>
            )}
            <label>
                내용
                <textarea value={content} onChange={(e) => setContent(e.target.value)}
                          rows={6} maxLength={MAX_LENGTH}
                          placeholder="읽은 범위, 질문, 소개 등을 자유롭게 적어 보세요" />
                <span className="muted small counter">{content.length} / {MAX_LENGTH}</span>
            </label>

            {error && <p className="error">{error}</p>}
            <div className="form-buttons">
                <button type="button" className="button secondary" onClick={onCancel} disabled={submitting}>
                    취소
                </button>
                <button type="submit" className="button" disabled={submitting}>
                    {submitting ? '저장 중...' : isEdit ? '수정 완료' : '글 올리기'}
                </button>
            </div>
        </form>
    );
}