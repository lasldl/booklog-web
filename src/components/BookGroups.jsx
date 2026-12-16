import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import GroupCard from './GroupCard.jsx';

const PREVIEW_SIZE = 3;

export default function BookGroups({ bookId, canCreate }) {
    const [groups, setGroups] = useState(null);
    const [hasNext, setHasNext] = useState(false);

    useEffect(() => {
        let ignore = false;
        const params = new URLSearchParams({ bookId, status: 'RECRUITING', page: 1, size: PREVIEW_SIZE });
        api(`/api/v1/groups?${params}`, { auth: false })
            .then((result) => {
                if (ignore) return;
                setGroups(result.content);
                setHasNext(result.hasNext);
            })
            .catch(() => {
                if (!ignore) setGroups([]);
            });
        return () => {
            ignore = true;
        };
    }, [bookId]);

    if (groups === null) return null;

    return (
        <>
            <div className="page-header">
                <h2 className="section-title">모집 중인 모임</h2>
                <Link to={`/groups?bookId=${bookId}`}>{hasNext ? '모임 더 보기' : '이 책의 모임 전체'}</Link>
            </div>
            {groups.length === 0 ? (
                <p className="muted">
                    이 책으로 모집 중인 모임이 없어요.
                    {canCreate && <> <Link to={`/groups/new?bookId=${bookId}`}>모임 만들기</Link></>}
                </p>
            ) : (
                <ul className="book-list">
                    {groups.map((group) => <GroupCard key={group.id} group={group} />)}
                </ul>
            )}
        </>
    );
}