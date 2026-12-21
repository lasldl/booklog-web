import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../api/client.js';
import BookCover from '../components/BookCover.jsx';
import { READING_STATUS_OPTIONS } from '../constants/readingStatus.jsx';

const PAGE_SIZE = 10;

export default function SearchPage() {
    const navigate = useNavigate();

    const [query, setQuery] = useState('');
    const [searchedQuery, setSearchedQuery] = useState('');
    const [books, setBooks] = useState([]);
    const [page, setPage] = useState(1);
    const [isEnd, setIsEnd] = useState(true);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [shelfIsbns, setShelfIsbns] = useState(new Set());
    const [openingIsbn, setOpeningIsbn] = useState(null);

    useEffect(() => {
        api('/api/v1/shelf/books')
            .then((shelfBooks) => setShelfIsbns(new Set(shelfBooks.map((book) => book.isbn))))
            .catch(() => {});
    }, []);

    async function search(keyword, nextPage) {
        setLoading(true);
        setMessage('');
        try {
            const params = new URLSearchParams({ query: keyword, page: nextPage, size: PAGE_SIZE });
            const result = await api(`/api/v1/books/search?${params}`);
            setBooks((prev) => (nextPage === 1 ? result.books : [...prev, ...result.books]));
            setPage(nextPage);
            setIsEnd(result.isEnd);
            setSearchedQuery(keyword);
        } catch (e) {
            setMessage(e.message);
        } finally {
            setLoading(false);
        }
    }

    function handleSubmit(event) {
        event.preventDefault();
        const keyword = query.trim();
        if (keyword) {
            search(keyword, 1);
        }
    }

    async function addToShelf(isbn, status) {
        try {
            await api('/api/v1/shelf', { method: 'POST', body: { isbn, status } });
            setShelfIsbns((prev) => new Set(prev).add(isbn));
        } catch (e) {
            if (e.code === 'ALREADY_ON_SHELF') {
                setShelfIsbns((prev) => new Set(prev).add(isbn));
            } else {
                setMessage(e.message);
            }
        }
    }

    async function openDetail(isbn) {
        setOpeningIsbn(isbn);
        setMessage('');
        try {
            const book = await api('/api/v1/books', { method: 'POST', body: { isbn } });
            navigate(`/books/${book.id}`);
        } catch (e) {
            setMessage(e.message);
            setOpeningIsbn(null);
        }
    }

    return (
        <section>
            <h1>책 검색</h1>
            <form onSubmit={handleSubmit} className="search-bar">
                <input value={query} onChange={(e) => setQuery(e.target.value)}
                       placeholder="책 제목이나 저자를 입력하세요" />
                <button type="submit" className="button" disabled={loading}>검색</button>
            </form>

            {message && <p className="error">{message}</p>}

            {searchedQuery && books.length === 0 && !loading && (
                <p className="muted">"{searchedQuery}"에 대한 검색 결과가 없어요.</p>
            )}

            <ul className="book-list">
                {books.map((book) => (
                    <SearchResultItem key={book.isbn} book={book}
                                      onShelf={shelfIsbns.has(book.isbn)}
                                      opening={openingIsbn === book.isbn}
                                      onAdd={addToShelf}
                                      onOpen={openDetail} />
                ))}
            </ul>

            {!isEnd && (
                <button type="button" className="button secondary" disabled={loading}
                        onClick={() => search(searchedQuery, page + 1)}>
                    {loading ? '불러오는 중...' : '더 보기'}
                </button>
            )}
        </section>
    );
}

function SearchResultItem({ book, onShelf, opening, onAdd, onOpen }) {
    const [status, setStatus] = useState('WANT_TO_READ');
    const [adding, setAdding] = useState(false);

    async function handleAdd() {
        setAdding(true);
        await onAdd(book.isbn, status);
        setAdding(false);
    }

    return (
        <li className="book-item">
            <BookCover src={book.thumbnailUrl} title={book.title} />
            <div className="book-info">
                <button type="button" className="book-title-button" disabled={opening}
                        onClick={() => onOpen(book.isbn)}>
                    {book.title}
                </button>
                <span className="muted">
                    {book.authors.join(', ')} · {book.publisher}
                    {book.publishedDate && ` · ${book.publishedDate.slice(0, 4)}`}
                </span>
                <span className="muted small">
                    {opening ? '책 정보를 여는 중...' : '제목을 누르면 다른 사람들의 기록과 모임을 볼 수 있어요'}
                </span>
            </div>
            <div className="book-actions">
                {onShelf ? (
                    <span className="badge">서재에 있음</span>
                ) : (
                    <>
                        <select value={status} onChange={(e) => setStatus(e.target.value)}>
                            {READING_STATUS_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                        </select>
                        <button type="button" className="button" disabled={adding} onClick={handleAdd}>
                            {adding ? '담는 중...' : '서재에 담기'}
                        </button>
                    </>
                )}
            </div>
        </li>
    );
}