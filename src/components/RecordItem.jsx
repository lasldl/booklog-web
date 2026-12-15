
import { Link } from 'react-router';

function Stars({ rating }) {
    return <span className="rating">{'★'.repeat(rating)}{'☆'.repeat(5 - rating)}</span>;
}

export default function RecordItem({ record, showBook = false }) {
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
                <span className="muted small">{record.createdAt.slice(0, 10)}</span>
            </div>
            <p className="record-content">{record.content}</p>
        </li>
    );
}