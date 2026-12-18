// 날짜 문자열을 한국식 날짜로 표시 (값이 없으면 '-')
// - 시각이 있는 값(2026-12-04T06:17:00.000Z): 브라우저 시간대 기준 날짜
// - 날짜만 있는 값(2026-12-04): 그대로 표시 (new Date로 바꾸면 UTC 자정이라 지역에 따라 하루가 밀림)
export default function formatDate(value) {
  if (!value) return '-'
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (dateOnly) return `${dateOnly[1]}. ${Number(dateOnly[2])}. ${Number(dateOnly[3])}.`
  return new Date(value).toLocaleDateString('ko-KR')
}
// 오늘 날짜 'YYYY-MM-DD' (브라우저 시간대 기준, toISOString은 UTC라 오전 9시 전에는 어제 날짜가 됨)
export function localToday() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}


// 분을 '1시간 30분'처럼 표시 (60분 미만은 '45분', 딱 맞으면 '2시간')
export function formatMinutes(minutes) {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest}분`
  return rest === 0 ? `${hours}시간` : `${hours}시간 ${rest}분`
}