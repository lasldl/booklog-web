import { Route, Routes } from 'react-router';
import Layout from './components/Layout.jsx';
import ComingSoon from './components/ComingSoon.jsx';
import RequireAuth from './auth/RequireAuth.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import NaverCallbackPage from './pages/NaverCallbackPage.jsx';
import SearchPage from './pages/SearchPage.jsx';
import ShelfPage from './pages/ShelfPage.jsx';
import BookDetailPage from './pages/BookDetailPage.jsx';
import MyRecordsPage from './pages/MyRecordsPage.jsx';
import GroupsPage from './pages/GroupsPage.jsx';
import CreateGroupPage from './pages/CreateGroupPage.jsx';
import GroupDetailPage from './pages/GroupDetailPage.jsx';
import PostDetailPage from './pages/PostDetailPage.jsx';
import StatsPage from './pages/StatsPage.jsx';

export default function App() {
    return (
        <Routes>
            <Route element={<Layout />}>
                <Route index element={<HomePage />} />
                <Route path="login" element={<LoginPage />} />
                <Route path="signup" element={<SignupPage />} />
                <Route path="oauth/naver/callback" element={<NaverCallbackPage />} />
                <Route path="books/:bookId" element={<BookDetailPage />} />
                <Route path="groups" element={<GroupsPage />} />
                <Route path="groups/:groupId" element={<GroupDetailPage />} />

                <Route element={<RequireAuth />}>
                    <Route path="search" element={<SearchPage />} />
                    <Route path="shelf" element={<ShelfPage />} />
                    <Route path="records" element={<MyRecordsPage />} />
                    <Route path="stats" element={<StatsPage />} />
                    <Route path="groups/new" element={<CreateGroupPage />} />
                    <Route path="groups/:groupId/posts/:postId" element={<PostDetailPage />} />
                </Route>

                <Route path="*" element={<ComingSoon title="페이지를 찾을 수 없어요" />} />
            </Route>
        </Routes>
    );
}