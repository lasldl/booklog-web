import { Link } from 'react-router';
import { useAuth } from '../auth/AuthContext.jsx';

export default function HomePage() {
    const { member } = useAuth();

    return (
        <section className="hero">
            <h1>읽은 책을 기록하고, 같이 읽을 사람을 찾아요</h1>
            <p className="muted">
                책을 검색해 서재에 담고, 기록을 남기고, 같은 책을 읽는 사람들과 독서모임을 만들어 보세요.
            </p>
            {member ? (
                <Link to="/search" className="button">책 검색하러 가기</Link>
            ) : (
                <Link to="/signup" className="button">시작하기</Link>
            )}
        </section>
    );
}