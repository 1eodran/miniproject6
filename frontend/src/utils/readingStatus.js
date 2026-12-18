// 독서 상태 (백엔드 ReadingStatus와 같은 값) — 목록, 상세, 필터에서 같이 사용
const READING_STATUSES = [
  { value: 'WANT_TO_READ', label: '읽고 싶은 책', color: '#7a6aa8' },
  { value: 'READING', label: '읽는 중', color: '#3d5a99' },
  { value: 'COMPLETED', label: '완독', color: '#2f6f6a' },
]

// 값으로 상태 정보 찾기 (없거나 모르는 값이면 undefined)
export function getReadingStatus(value) {
  return READING_STATUSES.find((status) => status.value === value)
}

// 상태가 없는 책 (지금 등록 폼으로 꽂은 책) — 화면 필터에서만 쓰는 값, 서버에는 없음
export const NO_STATUS = { value: 'NONE', label: '상태 없음', color: '#6b7280' }

// 필터 값('전체', 상태 값, NO_STATUS.value)에 책이 해당하는지
export function matchesStatus(book, value) {
  if (value === '전체') return true
  if (value === NO_STATUS.value) return !getReadingStatus(book.readingStatus)
  return book.readingStatus === value
}

export default READING_STATUSES