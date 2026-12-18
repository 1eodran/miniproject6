// JWT 토큰 보관
// - accessToken: 메모리(변수)에만 둠. 30분짜리라 새로고침으로 사라져도 재발급으로 다시 받음
// - refreshToken: localStorage에 둠. 새로고침해도 로그인 상태를 되살릴 수 있게
// api.js와 App.jsx는 아래 함수로만 토큰을 읽고 씀

const REFRESH_TOKEN_KEY = 'aivle-library.refreshToken'

let accessToken = null

// localStorage는 시크릿 모드, 저장 차단 설정에서 에러가 날 수 있어서 try/catch로 감쌈
function readStorage(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeStorage(key, value) {
  try {
    if (value) localStorage.setItem(key, value)
    else localStorage.removeItem(key)
  } catch {
    // 저장 못 해도 이번 접속 동안은 메모리의 accessToken으로 동작
  }
}

export function getAccessToken() {
  return accessToken
}

export function getRefreshToken() {
  return readStorage(REFRESH_TOKEN_KEY)
}

// 로그인, 재발급 응답을 받으면 호출 (재발급 때 refreshToken도 새로 오므로 둘 다 교체)
export function setTokens({ accessToken: nextAccessToken, refreshToken }) {
  accessToken = nextAccessToken ?? null
  writeStorage(REFRESH_TOKEN_KEY, refreshToken ?? null)
}

// 로그아웃, 재발급 실패 시 호출
export function clearTokens() {
  accessToken = null
  writeStorage(REFRESH_TOKEN_KEY, null)
}
