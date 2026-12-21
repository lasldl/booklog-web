import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';

export default function StatsPage() {
    const [year, setYear] = useState(new Date().getFullYear());
    return <StatsContent key={year} year={year} onYearChange={setYear} />;
}

function StatsContent({ year, onYearChange }) {
    const [stats, setStats] = useState(null);
    const [message, setMessage] = useState('');

    useEffect(() => {
        let ignore = false;
        api(`/api/v1/members/me/stats?year=${year}`)
            .then((data) => {
                if (!ignore) setStats(data);
            })
            .catch((e) => {
                if (!ignore) setMessage(e.message);
            });
        return () => {
            ignore = true;
        };
    }, [year]);

    return (
        <section>
            <div className="page-header">
                <h1>독서 통계</h1>
                {stats && (
                    <select className="year-select" value={year}
                            onChange={(e) => onYearChange(Number(e.target.value))}>
                        {stats.years.map((y) => (
                            <option key={y} value={y}>{y}년</option>
                        ))}
                    </select>
                )}
            </div>

            {message && <p className="error">{message}</p>}
            {!stats && !message && <p className="muted">불러오는 중...</p>}
            {stats && <StatsBody stats={stats} />}
        </section>
    );
}

function StatsBody({ stats }) {
    const { year, summary, monthlyFinished, ratings } = stats;
    const empty = summary.finished === 0 && summary.records === 0;

    return (
        <>
            <div className="summary-grid">
                <SummaryCard value={summary.finished} unit="권" label={`${year}년 완독`} />
                <SummaryCard value={summary.records} unit="개" label={`${year}년 남긴 기록`} />
                <SummaryCard value={summary.reading} unit="권" label="읽는 중 (현재)" />
                <SummaryCard value={summary.wantToRead} unit="권" label="읽을 책 (현재)" />
            </div>

            {empty && (
                <p className="notice">
                    {year}년에는 아직 완독한 책이나 남긴 기록이 없어요.{' '}
                    <Link to="/shelf">내 서재</Link>에서 책을 완독으로 바꾸거나 기록을 남겨 보세요.
                </p>
            )}

            <div className="stats-grid">
                <div className="chart-card">
                    <h2 className="chart-title">월별 완독</h2>
                    <MonthlyChart months={monthlyFinished} />
                </div>
                <div className="chart-card">
                    <h2 className="chart-title">별점 분포</h2>
                    <RatingChart ratings={ratings} />
                </div>
            </div>
        </>
    );
}

function SummaryCard({ value, unit, label }) {
    return (
        <div className="summary-card">
            <span className="summary-value">
                {value}<span className="summary-unit">{unit}</span>
            </span>
            <span className="summary-label">{label}</span>
        </div>
    );
}

function MonthlyChart({ months }) {
    const max = Math.max(1, ...months.map((m) => m.count));

    return (
        <div className="month-chart">
            {months.map(({ month, count }) => (
                <div key={month} className="month-col" title={`${month}월 ${count}권`}>
                    <div className="month-bar-area">
                        {count > 0 && <span className="month-count">{count}</span>}
                        <div className="month-bar" style={{ height: `${(count / max) * 100}%` }} />
                    </div>
                    <span className="month-label">{month}월</span>
                </div>
            ))}
        </div>
    );
}

function RatingChart({ ratings }) {
    const total = ratings.reduce((sum, r) => sum + r.count, 0);
    const max = Math.max(1, ...ratings.map((r) => r.count));

    if (total === 0) {
        return <p className="muted">이 해에 별점을 남긴 기록이 없어요.</p>;
    }

    return (
        <div className="rating-chart">
            {ratings.map(({ rating, count }) => (
                <div key={rating} className="rating-row">
                    <span className="rating">{'★'.repeat(rating)}{'☆'.repeat(5 - rating)}</span>
                    <div className="rating-track">
                        <div className="rating-fill" style={{ width: `${(count / max) * 100}%` }} />
                    </div>
                    <span className="muted small rating-number">{count}</span>
                </div>
            ))}
        </div>
    );
}