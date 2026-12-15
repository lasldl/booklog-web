const REFRESH_KEY = 'booklog.refreshToken';

let accessToken = null;
let refreshPromise = null;

export class ApiError extends Error {
    constructor(status, code, message) {
        super(message);
        this.status = status;
        this.code = code;
    }
}

export function setTokens(tokens) {
    accessToken = tokens.accessToken;
    localStorage.setItem(REFRESH_KEY, tokens.refreshToken);
}

export function clearTokens() {
    accessToken = null;
    localStorage.removeItem(REFRESH_KEY);
}

export function hasSession() {
    return localStorage.getItem(REFRESH_KEY) !== null;
}

async function toApiError(res) {
    try {
        const data = await res.json();
        return new ApiError(res.status, data.code, data.message);
    } catch {
        return new ApiError(res.status, 'UNKNOWN', '요청을 처리하지 못했습니다.');
    }
}

function send(path, method, body) {
    const headers = {};
    if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
    }
    if (accessToken) {
        headers['Authorization'] = `Bearer ${accessToken}`;
    }
    return fetch(path, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
    });
}

async function refresh() {
    if (!refreshPromise) {
        refreshPromise = (async () => {
            const refreshToken = localStorage.getItem(REFRESH_KEY);
            if (!refreshToken) {
                throw new ApiError(401, 'UNAUTHORIZED', '로그인이 필요합니다.');
            }
            const res = await fetch('/api/v1/auth/token/refresh', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ refreshToken }),
            });
            if (!res.ok) {
                clearTokens();
                throw await toApiError(res);
            }
            setTokens(await res.json());
        })().finally(() => {
            refreshPromise = null;
        });
    }
    return refreshPromise;
}

export async function api(path, { method = 'GET', body, auth = true } = {}) {
    if (auth && !accessToken && hasSession()) {
        await refresh();
    }

    let res = await send(path, method, body);

    if (res.status === 401 && auth && hasSession()) {
        await refresh();
        res = await send(path, method, body);
    }

    if (!res.ok) {
        throw await toApiError(res);
    }
    if (res.status === 204) {
        return null;
    }
    return res.json();
}

export async function logoutRequest() {
    const refreshToken = localStorage.getItem(REFRESH_KEY);
    clearTokens();
    if (refreshToken) {
        await fetch('/api/v1/auth/logout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken }),
        }).catch(() => {});
    }
}