import { getAccessToken, getRefreshToken, setTokens, clearTokens } from './tokenStorage'

// 서버 요청은 모두 이 파일에서 처리
// 백엔드와 연동할 때는 이 파일만 고치면 되도록 App.jsx에서는 아래 함수만 사용

// 백엔드 주소 (명세 Base URL /api/v1까지). my-app/.env에 VITE_API_URL을 넣으면 그 값을 씀
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1'

// 실패한 요청 (status로 401, 409 등을, code로 DUPLICATE_EMAIL 등을 구분할 수 있음)
export class ApiError extends Error {
  constructor(status, message, code) {
    super(message)
    this.status = status
    this.code = code
  }
}

// 실패 응답에서 에러 코드 찾기
// - 명세 형식: { status, code, message }
// - 예전 백엔드 형식: { message: 'DUPLICATE_EMAIL' } (code 없이 message에 코드)
function errorCodeOf(body) {
  if (body?.code) return body.code
  if (/^[A-Z_]+$/.test(body?.message ?? '')) return body.message
  return undefined
}

// 실패 응답에서 화면에 보여 줄 문구 고르기
// 백엔드 응답 { status, code, message, fields }의 message는 화면용 한글 문구
// (400 입력 규칙 위반이면 첫 번째 fields[].reason과 같은 문구). 한글이 아니면 코드별 문구로 대신함
function errorMessageOf(status, body, code, fallback) {
  if (/[가-힣]/.test(body?.message ?? '')) return body.message
  if (code && ERROR_MESSAGES[code]) return ERROR_MESSAGES[code]
  if (status === 400) return ERROR_MESSAGES.INVALID_INPUT
  if (status >= 500) return ERROR_MESSAGES.INTERNAL_ERROR
  return fallback
}

// 재발급까지 실패해 로그인이 풀렸을 때 App에 알릴 함수 (App이 setOnAuthExpired로 등록)
let onAuthExpired = null
export function setOnAuthExpired(callback) {
  onAuthExpired = callback
}

// 여러 요청이 동시에 401을 받아도 재발급은 한 번만 (진행 중인 재발급을 함께 기다림)
let reissuePromise = null
function reissueOnce() {
  if (!reissuePromise) reissuePromise = reissue().finally(() => { reissuePromise = null })
  return reissuePromise
}

// 공통 요청: JSON으로 보내고 JSON으로 받기, 실패하면 ApiError
// - accessToken이 있으면 Authorization 헤더를 붙임
// - 401이면 토큰을 재발급받아 한 번만 다시 요청 (/auth/* 요청은 제외: 로그인 401은 비밀번호 틀림)
async function request(path, method = 'GET', data, retry = true) {
  const headers = { 'Content-Type': 'application/json' }
  const accessToken = getAccessToken()
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`

  const response = await fetch(API_BASE + path, {
    method,
    headers,
    body: data ? JSON.stringify(data) : undefined,
  })
  const body = await response.json().catch(() => null)

  if (response.status === 401 && retry && !path.startsWith('/auth/')) {
    try {
      await reissueOnce()
    } catch {
      clearTokens()
      onAuthExpired?.()
      throw new ApiError(401, '로그인이 만료되었습니다. 다시 로그인해 주세요.')
    }
    return request(path, method, data, false)
  }

  if (!response.ok) {
    const code = errorCodeOf(body)
    throw new ApiError(response.status, errorMessageOf(response.status, body, code, `${method} ${path} 실패 (${response.status})`), code)
  }
  return body
}

// ── 내 서재 (명세 6장) ──
// 내 서재 목록 (명세 6.2)
export function getBooks() {
  return request('/user-books')
}

// 내 서재 책 상세 (명세 6.3): 독서 기록 합계 stats도 함께 줌
export function getBook(userBookId) {
  return request(`/user-books/${userBookId}`)
}

// 내 서재에서 빼기 (명세 6.5): 그 책의 독서 기록과 AI 이미지도 함께 지워짐
export function deleteBook(userBookId) {
  return request(`/user-books/${userBookId}`, 'DELETE')
}

// 수정 (명세 6.4 PATCH): 보낸 필드만 바꿈. 독서 상태를 바꾸면 서버가 날짜를 규칙대로 맞춤 (startedAt, completedAt을 보내면 그 날짜로)
// coverImageUrl에 PNG Data URL을 보내면 서버가 Storage에 올리고 공개 URL로 바꿔 저장 (명세 6.6)
export function updateBook(userBookId, changes) {
  return request(`/user-books/${userBookId}`, 'PATCH', changes)
}

// 책 꽂기: 독서 상태, 별점, 리뷰를 함께 저장 (명세 6.1 POST /user-books)
// - bookId: 전체 도서에서 고른 책
// - newBook: 찾는 책이 없어서 직접 입력한 책 { title, author, category, isbn? } (전체 도서에도 새로 추가됨)
// 둘 중 하나만 보냄. 이미 내 서재에 있는 책이면 409
// - startedAt, completedAt: 읽은 날짜 'YYYY-MM-DD' (선택, 비우면 서버가 날짜 규칙대로 채움)
export function addToShelf({ bookId, newBook, readingStatus, rating, content, startedAt, completedAt }) {
  const target = bookId ? { bookId } : { newBook }
  return request('/user-books', 'POST', { ...target, readingStatus, rating, content, startedAt, completedAt })
}

// ── 전체 도서 (명세 5장) ──
// 도서 검색: { content, page, size, totalElements, totalPages, hasNext }
// 조건(모두 선택): keyword(제목, 저자), title, author, isbn, category / page는 0부터, size 기본 20
export function searchBooks({ keyword, title, author, isbn, category, page = 0, size = 20 } = {}) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries({ keyword, title, author, isbn, category, page, size })) {
    if (value !== undefined && value !== null && value !== '') params.set(key, value)
  }
  return request(`/books?${params}`)
}

// 도서 상세: 내 서재에 있으면 그 userBookId, 없으면 null을 함께 돌려줌
export function getCatalogBook(bookId) {
  return request(`/books/${bookId}`)
}

// ── 공개 서재 (명세 4.8) ──
// 홈 화면: 모든 회원(나 포함)의 읽는 중, 완독 책과 리뷰. 꽂은 시각 최신순, 페이지 단위
// { content: [{ memberId, displayName, userBookId, bookId, title, ... }], page, size, totalElements, totalPages, hasNext }
export function getPublicUserBooks({ page = 0, size = 20 } = {}) {
  return request(`/user-books/public?page=${page}&size=${size}`)
}

// ── 다른 회원 (명세 4.6, 4.7: 보기만 가능) ──
// 회원 프로필: { memberId, displayName, readingSummary: { wantToReadCount, readingCount, completedCount } }
export function getMemberProfile(memberId) {
  return request(`/members/${memberId}`)
}

// 회원 서재: 그 회원의 서재 항목 전체 (내 서재 목록과 같은 형식, 읽고 싶은 책 포함)
export function getMemberUserBooks(memberId) {
  return request(`/members/${memberId}/user-books`)
}

// ── 독서 캘린더 (명세 7장) ──
// 월별 캘린더 (명세 7.3): yearMonth는 'YYYY-MM'
// { yearMonth, summary: { readingDays, totalPagesRead, totalReadingMinutes }, days: [{ date, recordCount, totalPagesRead, totalReadingMinutes, books, thumbnailUrl }],
//   periods: [{ userBookId, title, coverImageUrl, startedAt, completedAt }] }  periods = 이 달과 겹치는 읽은 기간 (completedAt이 null이면 읽는 중)
export function getMonthlyCalendar(yearMonth) {
  return request(`/calendars/monthly?yearMonth=${yearMonth}`)
}

// 하루 기록 (명세 7.4): date는 'YYYY-MM-DD'
export function getDailyCalendar(date) {
  return request(`/calendars/daily?date=${date}`)
}

// 책별 기록 (명세 7.2): 이 책의 기록을 읽은 날짜 최근순으로
export function getBookCalendars(userBookId) {
  return request(`/user-books/${userBookId}/calendars`)
}

// 기록 작성 (명세 7.1): record = { readingDate, pagesRead, readingMinutes, memo }
// 읽고 싶은 책에 기록을 남기면 서버가 읽는 중으로 바꾸고 시작일을 기록 날짜로 채움
export function createCalendar(userBookId, record) {
  return request(`/user-books/${userBookId}/calendars`, 'POST', record)
}

// 기록 수정 (명세 7.6): 보낸 필드만 바꿈 (책은 바꿀 수 없음, 이미 만든 AI 이미지는 그대로)
export function updateCalendar(calendarId, changes) {
  return request(`/calendars/${calendarId}`, 'PATCH', changes)
}

// 기록 삭제 (명세 7.7): 응답은 {}
export function deleteCalendar(calendarId) {
  return request(`/calendars/${calendarId}`, 'DELETE')
}

// ── 회원 (JWT) ──
// 로그인: 토큰을 저장하고 { memberId, email }을 돌려줌
export async function login({ email, password }) {
  const result = await request('/auth/login', 'POST', { email, password })
  setTokens(result)
  return { memberId: result.memberId, email: result.email }
}

// 회원가입: 이미 가입된 이메일이면 409
export function signUp({ email, password }) {
  return request('/auth/signup', 'POST', { email, password })
}

// 로그아웃: 서버 API가 없어서 토큰만 지움
export function logout() {
  clearTokens()
}

// 토큰 재발급: refreshToken으로 두 토큰을 새로 받음
export async function reissue() {
  const refreshToken = getRefreshToken()
  if (!refreshToken) throw new ApiError(401, '로그인이 필요합니다.')
  const tokens = await request('/auth/reissue', 'POST', { refreshToken })
  setTokens(tokens)
  return tokens
}

// 내 정보 (명세 4.4): { memberId, email, readingSummary }
export function getMe() {
  return request('/members/me')
}

// 앱 시작 시 로그인 되살리기: refreshToken이 있으면 재발급 -> 내 정보. 실패하면 null
export async function restoreLogin() {
  if (!getRefreshToken()) return null
  try {
    await reissue()
    return await getMe()
  } catch {
    clearTokens()
    return null
  }
}

// ── AI 표지 ──
// Vite 개발 서버(server/generateCover.js)가 처리하므로 백엔드 주소가 아닌 현재 주소로 요청
export async function generateCover({ title, author, content, quality }) {
  const response = await fetch('/api/generate-cover', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: title.slice(0, 300),
      author: typeof author === 'string' ? author.trim().slice(0, 200) : '',
      content: content.slice(0, 3000),
      quality,
    }),
  })
  const image = await response.json().catch(() => null)
  if (!response.ok || !image?.b64_json) {
    throw new ApiError(response.status, image?.error ?? '표지 생성 응답을 읽을 수 없습니다.')
  }
  return image.b64_json
}

// 백엔드 에러 코드 -> 화면에 보여 줄 문구 (명세 1.4)
// 서버 문구가 한글이 아닐 때 쓰는 대신 문구 (AI_* 는 Vite 표지 생성 서버의 에러)
const ERROR_MESSAGES = {
  INVALID_INPUT: '입력값을 확인해 주세요.',
  AI_SAFETY_REJECTED: 'AI 안전 필터에 걸렸습니다. 내용을 바꿔 다시 시도해 주세요.',
  UNAUTHORIZED: '로그인이 필요합니다.',
  INVALID_CREDENTIALS: '이메일 또는 비밀번호가 맞지 않습니다.',
  FORBIDDEN: '권한이 없습니다.',
  MEMBER_NOT_FOUND: '회원을 찾을 수 없습니다.',
  BOOK_NOT_FOUND: '도서를 찾을 수 없습니다.',
  USER_BOOK_NOT_FOUND: '내 서재에서 책을 찾을 수 없습니다.',
  CALENDAR_NOT_FOUND: '독서 기록을 찾을 수 없습니다.',
  DUPLICATE_EMAIL: '이미 가입된 이메일입니다.',
  DUPLICATE_USER_BOOK: '이미 내 서재에 있는 책입니다.',
  AI_IMAGE_IN_PROGRESS: '이미 이미지를 만드는 중입니다.',
  INVALID_STATUS_TRANSITION: '독서 기록이 있는 책은 읽고 싶은 책으로 바꿀 수 없어요.',
  AI_RATE_LIMITED: 'AI 사용 한도를 넘었습니다. 잠시 후 다시 시도해 주세요.',
  INTERNAL_ERROR: '서버 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.',
  AI_GENERATION_FAILED: 'AI 이미지 생성에 실패했습니다. 다시 시도해 주세요.',
  AI_NOT_CONFIGURED: '서버에 AI 설정이 없습니다.',
}
