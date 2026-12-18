import { Link } from 'react-router';

function Stars({ rating }) {
    return <span className="rating">{'★'.repeat(rating)}{'☆'.repeat(5 - rating)}</span>;
}

/**
 * onToggleLike를 넘기면 좋아요 버튼, 안 넘기면 좋아요 수만 보여 준다.
 */
export default function RecordItem({
                                       record, showBook = false, onEdit, onDelete, liked = false, likeBusy = false, onToggleLike,
                                   }) {
    const edited = record.updatedAt !== record.createdAt;

    return (
        <li className="record-item">
            <div className="record-meta">
                {showBook ? (
                    <Link to={`/books/${record.bookId}`}><strong>{record.bookTitle}</strong></Link>
                ) : (
                    <strong>{record.writerNickname}</strong>
                )}
                {record.rating != null && <Stars rating={record.rating} />}
                {record.visibility === 'PRIVATE' && <span className="badge">비공개</span>}
                <span className="muted small">
                    {record.createdAt.slice(0, 10)}
                    {edited && ' (수정됨)'}
                </span>

                {(onEdit || onDelete) && (
                    <span className="record-actions">
                        {onEdit && (
                            <button type="button" className="link-button" onClick={onEdit}>수정</button>
                        )}
                        {onDelete && (
                            <button type="button" className="link-button danger" onClick={onDelete}>삭제</button>
                        )}
                    </span>
                )}
            </div>
            <p className="record-content">{record.content}</p>
            <div className="record-footer">
                {onToggleLike ? (
                    <button type="button" className={liked ? 'like-button liked' : 'like-button'}
                            aria-pressed={liked} disabled={likeBusy} onClick={onToggleLike}>
                        {liked ? '♥' : '♡'} {record.likeCount}
                    </button>
                ) : (
                    <span className="like-count">♥ {record.likeCount}</span>
                )}
            </div>
        </li>
    );
}