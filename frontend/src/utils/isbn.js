// ISBN을 백엔드와 같은 규칙으로 정리 (명세 1.3)
// 하이픈, 공백을 지우고 체크섬(마지막 확인 숫자)을 검사한 뒤 ISBN-13으로 돌려줌. 올바르지 않으면 null
// 예: '89-374-6044-0' -> '9788937460449', '978-89-374-6044-9' -> '9788937460449'
export function normalizeIsbn(raw) {
  const isbn = raw.replace(/[-\s]/g, '').toUpperCase()
  if (/^\d{9}[\dX]$/.test(isbn)) {
    // ISBN-10: 앞에서부터 10, 9, ..., 1을 곱한 합이 11로 나누어떨어져야 함 (X는 10)
    let sum = 0
    for (let i = 0; i < 10; i++) sum += (10 - i) * (isbn[i] === 'X' ? 10 : Number(isbn[i]))
    if (sum % 11 !== 0) return null
    const body = '978' + isbn.slice(0, 9)
    return body + isbn13CheckDigit(body)
  }
  if (/^97[89]\d{10}$/.test(isbn) && isbn13CheckDigit(isbn.slice(0, 12)) === Number(isbn[12])) return isbn
  return null
}

// ISBN-13 확인 숫자: 앞 12자리에 1, 3을 번갈아 곱한 합으로 계산
function isbn13CheckDigit(first12) {
  let sum = 0
  for (let i = 0; i < 12; i++) sum += Number(first12[i]) * (i % 2 === 0 ? 1 : 3)
  return (10 - (sum % 10)) % 10
}
