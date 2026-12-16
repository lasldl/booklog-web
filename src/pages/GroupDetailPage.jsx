import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';
import BookCover from '../components/BookCover.jsx';
import { APPLICATION_STATUS, GROUP_STATUS } from '../constants/groupStatus.jsx';

export default function GroupDetailPage() {
    const { groupId } = useParams();
    return <GroupDetail key={groupId} groupId={groupId} />;
}

function GroupDetail({ groupId }) {
    const { member, loading: authLoading } = useAuth();

    const [group, setGroup] = useState(null);
    const [groupError, setGroupError] = useState('');
    // undefined: 아직 모름, null: 신청한 적 없음, 객체: { group, leader, myStatus }
    const [mine, setMine] = useState(undefined);
    const [acting, setActing] = useState(false);
    const [message, setMessage] = useState('');
    const [notice, setNotice] = useState('');

    useEffect(() => {
        let ignore = false;
        api(`/api/v1/groups/${groupId}`, { auth: false })
            .then((data) => {
                if (!ignore) setGroup(data);
            })
            .catch((e) => {
                if (!ignore) setGroupError(e.status === 404 ? '모임을 찾을 수 없어요.' : e.message);
            });
        return () => {
            ignore = true;
        };
    }, [groupId]);

    useEffect(() => {
        if (!member) return;
        let ignore = false;
        api('/api/v1/members/me/groups')
            .then((items) => {
                if (!ignore) setMine(items.find((item) => item.group.id === Number(groupId)) ?? null);
            })
            .catch(() => {
                if (!ignore) setMine(null);
            });
        return () => {
            ignore = true;
        };
    }, [member, groupId]);

    async function refreshGroup() {
        try {
            setGroup(await api(`/api/v1/groups/${groupId}`, { auth: false }));
        } catch (e) {
            setMessage(e.message);
        }
    }

    async function run(action) {
        setActing(true);
        setMessage('');
        setNotice('');
        try {
            await action();
        } catch (e) {
            setMessage(e.message);
        } finally {
            setActing(false);
        }
    }

    function apply() {
        return run(async () => {
            await api(`/api/v1/groups/${groupId}/applications`, { method: 'POST' });
            setMine({ group, leader: false, myStatus: 'PENDING' });
            setNotice('참여 신청을 보냈어요. 모임장이 승인하면 참여할 수 있어요.');
        });
    }

    function cancel() {
        if (!window.confirm('참여 신청을 취소할까요?')) return;
        return run(async () => {
            await api(`/api/v1/groups/${groupId}/applications/me`, { method: 'DELETE' });
            setMine(null);
            setNotice('신청을 취소했어요.');
        });
    }

    function close() {
        if (!window.confirm('모집을 마감할까요? 마감하면 다시 열 수 없어요.')) return;
        return run(async () => {
            setGroup(await api(`/api/v1/groups/${groupId}/close`, { method: 'PATCH' }));
            setNotice('모집을 마감했어요.');
        });
    }

    if (groupError) {
        return (
            <section>
                <p className="error">{groupError}</p>
                <Link to="/groups">모임 목록으로 돌아가기</Link>
            </section>
        );
    }
    if (!group) {
        return <p className="muted">불러오는 중...</p>;
    }

    const recruiting = group.status === 'RECRUITING';
    const isLeader = Boolean(member && mine?.leader);

    function renderMyAction() {
        if (authLoading) return null;
        if (!member) {
            return (
                <p className="muted">
                    <Link to="/login" state={{ from: `/groups/${groupId}` }}>로그인</Link>하면
                    참여 신청을 할 수 있어요.
                </p>
            );
        }
        if (mine === undefined) return null;
        if (mine?.leader) {
            return (
                <div className="group-actions">
                    <span className="badge">내가 만든 모임</span>
                    {recruiting && (
                        <button type="button" className="button secondary" disabled={acting} onClick={close}>
                            모집 마감
                        </button>
                    )}
                </div>
            );
        }
        if (!mine) {
            return recruiting ? (
                <div className="group-actions">
                    <button type="button" className="button" disabled={acting} onClick={apply}>
                        참여 신청
                    </button>
                </div>
            ) : (
                <p className="muted">모집이 마감된 모임이에요.</p>
            );
        }
        if (mine.myStatus === 'PENDING') {
            return (
                <div className="group-actions">
                    <span className="badge">신청 대기 중</span>
                    <button type="button" className="link-button danger" disabled={acting} onClick={cancel}>
                        신청 취소
                    </button>
                </div>
            );
        }
        return (
            <div className="group-actions">
                <span className={mine.myStatus === 'REJECTED' ? 'badge closed' : 'badge'}>
                    {APPLICATION_STATUS[mine.myStatus]}
                </span>
            </div>
        );
    }

    return (
        <section>
            <div className="book-detail">
                <BookCover src={group.book.thumbnailUrl} title={group.book.title} size="lg" />
                <div className="book-info">
                    <span>
                        <span className={recruiting ? 'badge' : 'badge closed'}>{GROUP_STATUS[group.status]}</span>
                    </span>
                    <h1>{group.title}</h1>
                    <Link to={`/books/${group.book.id}`}>{group.book.title}</Link>
                    <span className="muted">
                        모임장 {group.leaderNickname} · {group.currentCount}/{group.capacity}명
                    </span>
                    <span className="muted small">{group.createdAt.slice(0, 10)} 개설</span>
                </div>
            </div>

            {group.description && <p className="group-detail-description">{group.description}</p>}

            {renderMyAction()}
            {notice && <p className="notice">{notice}</p>}
            {message && <p className="error">{message}</p>}

            {isLeader && <ApplicationPanel groupId={groupId} onApproved={refreshGroup} />}
        </section>
    );
}

function ApplicationPanel({ groupId, onApproved }) {
    const [applications, setApplications] = useState(null);
    const [busyId, setBusyId] = useState(null);
    const [message, setMessage] = useState('');

    useEffect(() => {
        let ignore = false;
        api(`/api/v1/groups/${groupId}/applications`)
            .then((data) => {
                if (!ignore) setApplications(data);
            })
            .catch((e) => {
                if (!ignore) setMessage(e.message);
            });
        return () => {
            ignore = true;
        };
    }, [groupId]);

    async function decide(application, action) {
        setBusyId(application.id);
        setMessage('');
        try {
            const updated = await api(
                `/api/v1/groups/${groupId}/applications/${application.id}/${action}`,
                { method: 'POST' },
            );
            setApplications((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
            if (action === 'approve') {
                await onApproved();
            }
        } catch (e) {
            setMessage(e.message);
        } finally {
            setBusyId(null);
        }
    }

    if (applications === null) {
        return message ? <p className="error">{message}</p> : <p className="muted">신청 목록을 불러오는 중...</p>;
    }

    const pending = applications.filter((a) => a.status === 'PENDING');
    const approved = applications.filter((a) => a.status === 'APPROVED');
    const rejected = applications.filter((a) => a.status === 'REJECTED');

    return (
        <>
            <h2 className="section-title">대기 중인 신청 ({pending.length})</h2>
            {message && <p className="error">{message}</p>}
            {pending.length === 0 ? (
                <p className="muted">대기 중인 신청이 없어요.</p>
            ) : (
                <ul className="application-list">
                    {pending.map((a) => (
                        <li key={a.id} className="application-item">
                            <strong>{a.memberNickname}</strong>
                            <span className="muted small">{a.requestedAt.slice(0, 10)} 신청</span>
                            <span className="application-buttons">
                                <button type="button" className="button" disabled={busyId === a.id}
                                        onClick={() => decide(a, 'approve')}>
                                    승인
                                </button>
                                <button type="button" className="button secondary" disabled={busyId === a.id}
                                        onClick={() => decide(a, 'reject')}>
                                    거절
                                </button>
                            </span>
                        </li>
                    ))}
                </ul>
            )}

            <h2 className="section-title">참여 멤버 ({approved.length})</h2>
            <ul className="application-list">
                {approved.map((a) => (
                    <li key={a.id} className="application-item">
                        <strong>{a.memberNickname}</strong>
                        <span className="muted small">
                            {a.decidedAt ? `${a.decidedAt.slice(0, 10)} 참여` : ''}
                        </span>
                    </li>
                ))}
            </ul>

            {rejected.length > 0 && (
                <p className="muted small">
                    거절한 신청: {rejected.map((a) => a.memberNickname).join(', ')}
                </p>
            )}
        </>
    );
}