import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';
import BookCover from '../components/BookCover.jsx';
import { APPLICATION_STATUS, GROUP_STATUS } from '../constants/groupStatus.jsx';
import GroupBoard from '../components/GroupBoard.jsx';

export default function GroupDetailPage() {
    const { groupId } = useParams();
    return <GroupDetail key={groupId} groupId={groupId} />;
}

function GroupDetail({ groupId }) {
    const { member, loading: authLoading } = useAuth();
    const navigate = useNavigate();

    const [group, setGroup] = useState(null);
    const [groupError, setGroupError] = useState('');
    // undefined: 아직 모름, null: 신청 기록 없음, 객체: { group, leader, myStatus }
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

    function leave() {
        if (!window.confirm('모임에서 나갈까요? 나중에 모집 중일 때 다시 신청할 수 있어요.')) return;
        return run(async () => {
            await api(`/api/v1/groups/${groupId}/members/me`, { method: 'DELETE' });
            setMine((prev) => ({ ...prev, myStatus: 'LEFT' }));
            await refreshGroup();
            setNotice('모임에서 나왔어요.');
        });
    }

    function close() {
        if (!window.confirm('모집을 마감할까요?')) return;
        return run(async () => {
            setGroup(await api(`/api/v1/groups/${groupId}/close`, { method: 'PATCH' }));
            setNotice('모집을 마감했어요.');
        });
    }

    function reopen() {
        return run(async () => {
            setGroup(await api(`/api/v1/groups/${groupId}/reopen`, { method: 'PATCH' }));
            setNotice('모집을 다시 열었어요.');
        });
    }

    function dissolve() {
        if (!window.confirm('모임을 해산할까요? 모임과 신청 기록이 모두 삭제되고 되돌릴 수 없어요.')) return;
        return run(async () => {
            await api(`/api/v1/groups/${groupId}`, { method: 'DELETE' });
            navigate('/groups', { replace: true });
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
    const hasRoom = group.currentCount < group.capacity;
    const isLeader = Boolean(member && mine?.leader);
    const canUseBoard = Boolean(member && (mine?.leader || mine?.myStatus === 'APPROVED'));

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
                    {!recruiting && hasRoom && (
                        <button type="button" className="button secondary" disabled={acting} onClick={reopen}>
                            모집 다시 열기
                        </button>
                    )}
                    <button type="button" className="link-button danger" disabled={acting} onClick={dissolve}>
                        모임 해산
                    </button>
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

        switch (mine.myStatus) {
            case 'PENDING':
                return (
                    <div className="group-actions">
                        <span className="badge">신청 대기 중</span>
                        <button type="button" className="link-button danger" disabled={acting} onClick={cancel}>
                            신청 취소
                        </button>
                    </div>
                );
            case 'APPROVED':
                return (
                    <div className="group-actions">
                        <span className="badge">참여 중</span>
                        <button type="button" className="link-button danger" disabled={acting} onClick={leave}>
                            모임 나가기
                        </button>
                    </div>
                );
            case 'LEFT':
                return (
                    <div className="group-actions">
                        <span className="badge closed">탈퇴함</span>
                        {recruiting ? (
                            <button type="button" className="button" disabled={acting} onClick={apply}>
                                다시 신청
                            </button>
                        ) : (
                            <span className="muted small">모집이 다시 열리면 신청할 수 있어요.</span>
                        )}
                    </div>
                );
            case 'KICKED':
                return (
                    <div className="group-actions">
                        <span className="badge closed">내보내짐</span>
                        <span className="muted small">모임장이 내보낸 모임에는 다시 신청할 수 없어요.</span>
                    </div>
                );
            default:
                return (
                    <div className="group-actions">
                        <span className="badge closed">{APPLICATION_STATUS[mine.myStatus]}</span>
                    </div>
                );
        }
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

            {canUseBoard && <GroupBoard groupId={groupId} isLeader={isLeader} />}
            {isLeader && <ApplicationPanel groupId={groupId} onChanged={refreshGroup} />}
        </section>
    );
}

function ApplicationPanel({ groupId, onChanged }) {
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
        if (action === 'kick' && !window.confirm(`${application.memberNickname}님을 모임에서 내보낼까요? 다시 신청할 수 없게 돼요.`)) {
            return;
        }
        setBusyId(application.id);
        setMessage('');
        try {
            const updated = await api(
                `/api/v1/groups/${groupId}/applications/${application.id}/${action}`,
                { method: 'POST' },
            );
            setApplications((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
            if (action !== 'reject') {
                await onChanged();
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

    // 신청 시각 오름차순이고, 모임장 신청은 모임을 만들 때 생기므로 항상 맨 앞이다.
    const leaderApplicationId = applications[0]?.id;
    const pending = applications.filter((a) => a.status === 'PENDING');
    const approved = applications.filter((a) => a.status === 'APPROVED');
    const rejected = applications.filter((a) => a.status === 'REJECTED');
    const former = applications.filter((a) => a.status === 'LEFT' || a.status === 'KICKED');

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
                        {a.id === leaderApplicationId ? (
                            <span className="badge">모임장</span>
                        ) : (
                            <>
                                <span className="muted small">
                                    {a.decidedAt ? `${a.decidedAt.slice(0, 10)} 참여` : ''}
                                </span>
                                <span className="application-buttons">
                                    <button type="button" className="link-button danger" disabled={busyId === a.id}
                                            onClick={() => decide(a, 'kick')}>
                                        내보내기
                                    </button>
                                </span>
                            </>
                        )}
                    </li>
                ))}
            </ul>

            {rejected.length > 0 && (
                <p className="muted small">
                    거절한 신청: {rejected.map((a) => a.memberNickname).join(', ')}
                </p>
            )}
            {former.length > 0 && (
                <p className="muted small">
                    지난 멤버: {former.map((a) => `${a.memberNickname}(${APPLICATION_STATUS[a.status]})`).join(', ')}
                </p>
            )}
        </>
    );
}