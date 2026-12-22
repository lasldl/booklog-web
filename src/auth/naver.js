import { api } from '../api/client.js';

const NAVER_LOGIN_KEY = 'booklog.naverLogin';

export async function startNaverLogin(from = '/') {
    const state = crypto.randomUUID();
    sessionStorage.setItem(NAVER_LOGIN_KEY, JSON.stringify({ state, from }));

    const { url } = await api(
        `/api/v1/auth/naver/authorize-url?state=${encodeURIComponent(state)}`,
        { auth: false },
    );
    window.location.assign(url);
}

export function takeNaverLogin() {
    const saved = sessionStorage.getItem(NAVER_LOGIN_KEY);
    sessionStorage.removeItem(NAVER_LOGIN_KEY);
    return saved ? JSON.parse(saved) : null;
}