import { useEffect, useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Skeleton from '@mui/material/Skeleton'
import Alert from '@mui/material/Alert'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import PublicBookItem from './PublicBookItem'
import ShelfSkeleton from './ShelfSkeleton'
import { SHELF_SX } from './shelfStyle'
import READING_STATUSES from '../utils/readingStatus'
import { getMemberProfile, getMemberUserBooks } from '../api'

// 다른 회원의 서재 (읽기 전용): 프로필(명세 4.6) + 서재 목록(명세 4.7)
// 공개 서재와 달리 읽고 싶은 책도 보이고, 상태 탭으로 나눠 봄
// - memberId: 볼 회원 번호
// - onSelect(item): 책을 누르면 (읽기 전용 상세로. item에 작성자 memberId, displayName을 붙여 줌)
// - onBack(): 공개 서재로 돌아가기
function MemberShelf({ memberId, onSelect, onBack }) {
  const [profile, setProfile] = useState(null) // { memberId, displayName, readingSummary }
  const [items, setItems] = useState([])
  const [status, setStatus] = useState('전체')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // 회원이 바뀌면 프로필과 서재를 함께 불러오기
  useEffect(() => {
    let active = true // 다른 회원으로 바뀐 뒤 늦게 온 응답은 무시
    async function load() {
      setLoading(true)
      setError('')
      setStatus('전체')
      try {
        const [memberProfile, list] = await Promise.all([getMemberProfile(memberId), getMemberUserBooks(memberId)])
        if (!active) return
        setProfile(memberProfile)
        setItems(list)
      } catch (err) {
        if (active) setError(err.status === 404 ? '탈퇴했거나 없는 회원이에요.' : '회원 서재를 불러오지 못했습니다. 서버 연결을 확인해 주세요.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [memberId])

  const backButton = <Button startIcon={<ArrowBackIcon />} onClick={onBack}>모두의 서재로</Button>

  // 불러오는 동안: 실제 화면과 같은 자리에 제목, 권수, 탭, 빈 책을 회색으로 (돌아가기 버튼은 바로 쓸 수 있음)
  if (loading) return <Box>
    <Box sx={{ mb: 2 }}>{backButton}</Box>
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 3 }} aria-hidden="true">
      <Skeleton variant="text" width={200} sx={{ fontSize: 28 }} />
      <Skeleton variant="text" width={280} sx={{ fontSize: 14, mt: 0.5 }} />
    </Box>
    <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 1, mb: 3 }} aria-hidden="true">
      {[56, 96, 80, 72].map((width, index) => <Skeleton key={index} variant="rounded" width={width} height={32} sx={{ borderRadius: 4 }} />)}
    </Box>
    <ShelfSkeleton count={10} label="회원의 서재를 불러오는 중" />
  </Box>

  if (error) return <Box sx={{ maxWidth: 600, mx: 'auto' }}>
    <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
    {backButton}
  </Box>

  const shown = status === '전체' ? items : items.filter((item) => item.readingStatus === status)
  const countOf = (value) => items.filter((item) => item.readingStatus === value).length
  // 4.7 항목에는 작성자 정보가 없어서, 상세로 보낼 때 프로필의 작성자를 붙임
  const withAuthor = (item) => ({ ...item, memberId: profile.memberId, displayName: profile.displayName })

  return <Box>
    <Box sx={{ mb: 2 }}>{backButton}</Box>
    <Box sx={{ textAlign: 'center', mb: 3 }}>
      <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }}>{profile.displayName}님의 서재</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
        읽는 중 {profile.readingSummary.readingCount}권, 완독 {profile.readingSummary.completedCount}권, 읽고 싶은 책 {profile.readingSummary.wantToReadCount}권
      </Typography>
    </Box>

    {/* 독서 상태 탭 (권수는 받은 목록에서 셈) */}
    <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 1, mb: 3 }}>
      {[{ value: '전체', label: '전체', count: items.length }, ...READING_STATUSES.map((item) => ({ ...item, count: countOf(item.value) }))].map((tab) => <Chip
        key={tab.value} label={`${tab.label} ${tab.count}`} clickable
        color="primary" variant={status === tab.value ? 'filled' : 'outlined'}
        onClick={() => setStatus(tab.value)}
        sx={{ fontWeight: 700, bgcolor: status === tab.value ? undefined : 'background.paper' }}
      />)}
    </Box>

    {shown.length === 0
      ? <Typography color="text.secondary" sx={{ textAlign: 'center', py: 6 }}>
        {items.length === 0 ? '아직 서재에 꽂은 책이 없어요.' : '이 상태의 책이 없어요.'}
      </Typography>
      : <Box sx={SHELF_SX}>
        {shown.map((item) => <PublicBookItem key={item.userBookId} item={item} mine={false} onSelect={() => onSelect(withAuthor(item))} />)}
      </Box>}
  </Box>
}

export default MemberShelf
