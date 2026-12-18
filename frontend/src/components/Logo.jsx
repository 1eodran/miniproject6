// RE: VIEW 로고. size는 높이(px), 폭은 비율대로
// - 기본: public/logo.png (고양이 + 책 + RE: VIEW 글자) -> 로그인, 회원가입, 책 찾기
// - mark: public/logo-mark.png (고양이 + 책만, 정사각형) -> 헤더처럼 작게 쓰고 옆에 글자를 따로 둘 때
function Logo({ size = 28, mark = false }) {
  return <img src={mark ? '/logo-mark.png' : '/logo.png'} alt="" aria-hidden="true" height={size} style={{ display: 'block', width: 'auto' }} />
}

export default Logo
