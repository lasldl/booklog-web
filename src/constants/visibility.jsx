export const VISIBILITY = {
    PUBLIC: '공개',
    PRIVATE: '비공개',
};

export const VISIBILITY_OPTIONS = Object.entries(VISIBILITY)
    .map(([value, label]) => ({ value, label }));