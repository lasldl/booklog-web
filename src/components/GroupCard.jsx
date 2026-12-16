import { Link } from 'react-router';
import BookCover from './BookCover.jsx';
import { GROUP_STATUS } from '../constants/groupStatus.jsx';

export default function GroupCard({ group, children }) {
    return (
        <li className="book-item">
            <BookCover src={group.book.thumbnailUrl} title={group.book.title} />
            <div className="book-info">
                <Link to={`/groups/${group.id}`}><strong>{group.title}</strong></Link>
                <span className="muted">{group.book.title}</span>
                <span className="muted small">
                    모임장 {group.leaderNickname} · {group.currentCount}/{group.capacity}명
                </span>
                {group.description && <span className="group-description">{group.description}</span>}
            </div>
            <div className="book-actions">
                {children}
                <span className={group.status === 'RECRUITING' ? 'badge' : 'badge closed'}>
                    {GROUP_STATUS[group.status]}
                </span>
            </div>
        </li>
    );
}