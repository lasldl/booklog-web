import { useState } from 'react';
import { api } from '../api/client.js';
import { VISIBILITY_OPTIONS } from '../constants/visibility.jsx';

const MAX_LENGTH = 5000;

export default function RecordForm({ bookId, onCreated }) {
    const [content, setContent] = useState('');
    const [rating, setRating] = useState('');
    const [visibility, setVisibility] = useState('PUBLIC');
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
        try {
            const record = await api('/api/v1/records', {
                method: 'POST',
                body: {
                    bookId,
                    content: content.trim(),
                    rating: rating ? Number(rating) : null,
                    visibility,
                },
            });
            setContent('');
            setRating('');
            onCreated(record);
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
            <button type="submit" className="button" disabled={submitting}>
                {submitting ? '저장 중...' : '기록 남기기'}
            </button>
        </form>
    );
}