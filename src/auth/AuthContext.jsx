import { createContext, useContext, useEffect, useState } from 'react';
import { api, clearTokens, hasSession, logoutRequest, setTokens } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [member, setMember] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!hasSession()) {
            setLoading(false);
            return;
        }
        api('/api/v1/members/me')
            .then(setMember)
            .catch(() => clearTokens())
            .finally(() => setLoading(false));
    }, []);

    async function completeLogin(tokens) {
        setTokens(tokens);
        setMember(await api('/api/v1/members/me'));
    }

    async function login(loginId, password) {
        const tokens = await api('/api/v1/auth/login', {
            method: 'POST',
            body: { loginId, password },
            auth: false,
        });
        await completeLogin(tokens);
    }

    async function loginWithNaver(code, state) {
        const tokens = await api('/api/v1/auth/naver/login', {
            method: 'POST',
            body: { code, state },
            auth: false,
        });
        await completeLogin(tokens);
    }

    async function logout() {
        await logoutRequest();
        setMember(null);
    }

    return (
        <AuthContext.Provider value={{ member, loading, login, loginWithNaver, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}