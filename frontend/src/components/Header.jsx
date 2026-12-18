import AppBar from '@mui/material/AppBar'
import Toolbar from '@mui/material/Toolbar'
import Button from '@mui/material/Button'
import ButtonBase from '@mui/material/ButtonBase'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import LoginIcon from '@mui/icons-material/Login'
import LogoutIcon from '@mui/icons-material/Logout'
import AutoStoriesIcon from '@mui/icons-material/AutoStories'
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth'
import Logo from './Logo'

// 상단 바
// - 서가가 아닌 화면: '홈' 버튼
// - 로그인 전: '로그인' 버튼 (로그인/회원가입 화면에서는 숨김)
// - 로그인 후: '캘린더', '내 책장'(지금 그 화면이면 눌린 표시) + '로그아웃' 버튼
function Header({ page, user, onNavigate, onCalendar, onMyShelf, onLogout }) {
  const onAuthPage = page === 'login' || page === 'signup'
  // 앱 시작 시 저장된 로그인을 되살리는 중(page가 'checking')에는 로그인 여부를 아직 몰라서 오른쪽 버튼을 그리지 않음
  // (그리면 로그인한 사람에게도 '로그인' 버튼이 잠깐 보임)
  const checking = page === 'checking'
  return <AppBar position="sticky" elevation={0} sx={{ bgcolor: 'background.paper', color: 'primary.main', borderBottom: 1, borderColor: 'divider' }}>
    <Toolbar sx={{ maxWidth: 1100, width: '100%', mx: 'auto' }}>
      {/* 로고(고양이) + 서비스 이름: 누르면 홈으로 */}
      <ButtonBase onClick={() => onNavigate('list')} aria-label="RE: VIEW 홈" sx={{ gap: 1, alignItems: 'center', borderRadius: 1, pr: 1 }}>
        <Logo mark size={44} />
        <Typography component="span" sx={{ fontFamily: '"Gowun Batang", serif', fontWeight: 700, fontSize: 24, letterSpacing: 0.5, color: 'primary.main', lineHeight: 1 }}>
          RE: VIEW
        </Typography>
      </ButtonBase>
      <Box sx={{ flexGrow: 1 }} />
      {!checking && page !== 'list' && <Button startIcon={<ArrowBackIcon />} onClick={() => onNavigate('list')}>홈</Button>}
      {checking
        ? null
        : user
        ? <>
          <Button startIcon={<CalendarMonthIcon />} onClick={onCalendar} sx={{ ml: 1, bgcolor: page === 'calendar' ? 'action.selected' : undefined }}>캘린더</Button>
          <Button startIcon={<AutoStoriesIcon />} onClick={onMyShelf} sx={{ ml: 1, bgcolor: page === 'myshelf' ? 'action.selected' : undefined }}>내 책장</Button>
          <Button variant="outlined" startIcon={<LogoutIcon />} onClick={onLogout} sx={{ ml: 1 }}>로그아웃</Button>
        </>
        : !onAuthPage && <Button variant="contained" startIcon={<LoginIcon />} onClick={() => onNavigate('login')} sx={{ ml: 1 }}>로그인</Button>}
    </Toolbar>
  </AppBar>
}

export default Header
