import { useState } from 'react';
import { api } from '../api/client.js';
import { VISIBILITY_OPTIONS } from '../constants/visibility.jsx';

const MAX_LENGTH = 5000;

/**
 * record가 있으면 수정 폼, 없으면 bookId로 새 기록을 만드는 작성 폼이다.
 */
export default function RecordForm({ bookId, record, onSaved, onCancel }) {
    const isEdit = Boolean(record);

    const [content, setContent] = useState(record?.content ?? '');
    const [rating, setRating] = useState(record?.rating != null ? String(record.rating) : '');
    const [visibility, setVisibility] = useState(record?.visibility ?? 'PUBLIC');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();
        if (!content.trim()) {
            setError('내용을 입력해 주세요.');
            return;
        }
        setError('');
        setSubmitting(true);

        const body = {
            content: content.trim(),
            rating: rating ? Number(rating) : null,
            visibility,
        };

        try {
            const saved = isEdit
                ? await api(`/api/v1/records/${record.id}`, { method: 'PATCH', body })
                : await api('/api/v1/records', { method: 'POST', body: { ...body, bookId } });

            if (!isEdit) {
                setContent('');
                setRating('');
            }
            onSaved(saved);
        } catch (e) {
            setError(e.message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <form onSubmit={handleSubmit} className="form">
            <label>
                기록
                <textarea value={content} onChange={(e) => setContent(e.target.value)}
                          rows={5} maxLength={MAX_LENGTH}
                          placeholder="읽으면서 든 생각이나 기억에 남는 문장을 적어 보세요" />
                <span className="muted small counter">{content.length} / {MAX_LENGTH}</span>
            </label>

            <div className="form-row">
                <label>
                    별점
                    <select value={rating} onChange={(e) => setRating(e.target.value)}>
                        <option value="">선택 안 함</option>
                        {[5, 4, 3, 2, 1].map((n) => (
                            <option key={n} value={n}>{'★'.repeat(n)}</option>
                        ))}
                    </select>
                </label>
                <label>
                    공개 범위
                    <select value={visibility} onChange={(e) => setVisibility(e.target.value)}>
                        {VISIBILITY_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                    </select>
                </label>
            </div>

            {error && <p className="error">{error}</p>}
            <div className="form-buttons">
                {onCancel && (
                    <button type="button" className="button secondary" onClick={onCancel}
                            disabled={submitting}>
                        취소
                    </button>
                )}
                <button type="submit" className="button" disabled={submitting}>
                    {submitting ? '저장 중...' : isEdit ? '수정 완료' : '기록 남기기'}
                </button>
            </div>
        </form>
    );
}