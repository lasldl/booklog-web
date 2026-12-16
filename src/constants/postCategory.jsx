export const POST_CATEGORY = {
    NOTICE: '공지',
    INTRO: '소개',
    DISCUSSION: '토론·질문',
    FREE: '자유',
};

export const POST_CATEGORY_OPTIONS = Object.entries(POST_CATEGORY)
    .map(([value, label]) => ({ value, label }));