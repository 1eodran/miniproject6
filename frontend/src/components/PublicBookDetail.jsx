import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Rating from '@mui/material/Rating'
import Divider from '@mui/material/Divider'
import Link from '@mui/material/Link'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import LibraryAddIcon from '@mui/icons-material/LibraryAdd'
import OpenBook from './OpenBook'
import BookCover from './BookCover'
import formatDate from '../utils/formatDate'
import { getReadingStatus } from '../utils/readingStatus'

// 다른 회원의 서재 항목 상세 (읽기 전용): 공개 서재에서 남의 리뷰를 눌렀을 때
// 수정, 삭제, AI 표지 버튼은 없고, 같은 책을 내 서재에 꽂는 버튼만 있음
// - item: 공개 서재 항목 (명세 4.8: 작성자 memberId, displayName + 서재 항목 필드)
// - onAddToShelf(): 이 책을 내 서재에 꽂기 (내 서재에 이미 있으면 App이 내 상세로 보냄)
// - onOpenMember(memberId): 작성자 이름을 누르면 (그 회원의 서재로)
// - onBack(): 온 화면(공개 서재 또는 회원 서재)으로 돌아가기
function PublicBookDetail({ item, onAddToShelf, onOpenMember, onBack }) {
  const status = getReadingStatus(item.readingStatus)

  const left = <>
    <BookCover book={item} width={220} />
    <Button variant="contained" startIcon={<LibraryAddIcon />} onClick={onAddToShelf} sx={{ width: 220 }}>
      내 서재에 꽂기
    </Button>
  </>

  const right = <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
    <Typography variant="overline" color="text.secondary">
      <Link component="button" type="button" color="inherit" onClick={() => onOpenMember(item.memberId)} sx={{ font: 'inherit', fontWeight: 700 }}>
        {item.displayName}님
      </Link>의 리뷰
    </Typography>
    <Typography variant="h4" component="h1">{item.title}</Typography>
    <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1, mt: 1 }}>
      {item.author && <Typography color="text.secondary">{item.author}</Typography>}
      {item.category && <Chip label={item.category} size="small" color="primary" variant="outlined" />}
      {status && <Chip label={status.label} size="small" sx={{ bgcolor: status.color, color: '#fff', fontWeight: 700 }} />}
      {item.rating ? <Rating value={item.rating} readOnly sx={{ color: 'secondary.main', '& .MuiRating-iconEmpty': { color: '#d6d3cc' } }} /> : null}
    </Box>
    <Divider sx={{ my: 2 }} />
    <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', lineHeight: 1.8, flex: 1 }}>{item.content}</Typography>
    {/* 읽은 기간 (시작일이 있을 때만) */}
    {item.startedAt && <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>
      읽기 시작 {formatDate(item.startedAt)}{item.completedAt && <> · 완독 {formatDate(item.completedAt)}</>}
    </Typography>}
    <Typography variant="caption" color="text.secondary" sx={{ mt: item.startedAt ? 0.5 : 3 }}>
      등록 {formatDate(item.createdAt)} · 수정 {formatDate(item.updatedAt)}
    </Typography>
    <Box sx={{ display: 'flex', mt: 2, justifyContent: 'flex-end' }}>
      <Button startIcon={<ArrowBackIcon />} onClick={onBack}>목록으로</Button>
    </Box>
  </Box>

  return <OpenBook left={left} right={right} />
}

export default PublicBookDetail
