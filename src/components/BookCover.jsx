export default function BookCover({ src, title, size = 'md' }) {
    if (!src) {
        return <div className={`cover cover-${size} cover-empty`}>표지 없음</div>;
    }
    return <img className={`cover cover-${size}`} src={src} alt={title} loading="lazy" />;
}