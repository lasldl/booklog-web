export const READING_STATUS = {
    WANT_TO_READ: '읽을 책',
    READING: '읽는 중',
    FINISHED: '완독',
};

export const READING_STATUS_OPTIONS = Object.entries(READING_STATUS)
    .map(([value, label]) => ({ value, label }));