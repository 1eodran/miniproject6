import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import ButtonBase from '@mui/material/ButtonBase'
import Link from '@mui/material/Link'
import BookCover from './BookCover'
import formatDate from '../utils/formatDate'
import { getReadingStatus } from '../utils/readingStatus'

// 공개 서재, 회원 서재의 책 1권 (서가 디자인: BookItem과 같은 높이 구조)
// 위 여백 24 + 책 180 + 선반 16 + 이름표 60 = 280
// 이름표: 1줄 '제목 / 저자', 2줄 작성자 닉네임 (회원 서재처럼 작성자가 한 사람이면 꽂은 날)
// - mine: 내 서재의 책이면 닉네임 대신 '내 리뷰'
// - onSelect(item): 책을 누르면
// - onOpenMember(memberId): 닉네임을 누르면 (없으면 닉네임 대신 꽂은 날을 보여 줌)
function PublicBookItem({ item, mine, onSelect, onOpenMember }) {
  const status = getReadingStatus(item.readingStatus)
  const titleLine = item.author ? `${item.title} / ${item.author}` : item.title

  // 닉네임: 책 안의 별도 버튼. 누르면 책 클릭으로 번지지 않게 막음
  function handleAuthorClick(event) {
    event.stopPropagation()
    onOpenMember(item.memberId)
  }

  return <ButtonBase
    component="div" // 안에 닉네임 버튼이 들어가서 button 대신 div로 (키보드 선택은 ButtonBase가 처리)
    onClick={() => onSelect(item)}
    aria-label={`${titleLine}, ${mine ? '내' : (item.displayName ?? '') + '님의'} 리뷰 보기`}
    sx={{
      width: 124, height: 280, pt: 3, flexDirection: 'column', justifyContent: 'flex-start',
      '& .cover': { transition: 'transform .2s' },
      '&:hover .cover, &:focus-visible .cover': { transform: 'translateY(-10px)' },
    }}
  >
    <Box className="cover" sx={{ position: 'relative' }}>
      <BookCover book={item} width={120} />
      {/* 독서 상태 배지 (표지 왼쪽 아래) */}
      {status && <Box component="span" sx={{
        position: 'absolute', left: 6, bottom: 6, px: 0.75, py: 0.25, borderRadius: 999,
        bgcolor: status.color, color: '#fff', fontSize: 10, fontWeight: 700, lineHeight: 1.4,
        boxShadow: '0 1px 3px rgba(0,0,0,.3)',
      }}>{status.label}</Box>}
    </Box>
    <Box sx={{ mt: 2, width: 120, height: 60, textAlign: 'center', pt: 0.25 }}>
      {/* 길면 말줄임 (마우스를 올리면 전체가 보임) */}
      <Typography noWrap title={titleLine} sx={{ fontSize: 13, fontWeight: 700, lineHeight: 1.4 }}>{titleLine}</Typography>
      {onOpenMember
        ? <Link
          component="button" type="button" variant="caption" color="text.secondary" onClick={handleAuthorClick}
          sx={{ display: 'block', mx: 'auto', maxWidth: '100%', lineHeight: 1.4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
        >
          {mine ? '내 리뷰' : `${item.displayName}님`}
        </Link>
        : <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.4 }}>{formatDate(item.createdAt)}</Typography>}
    </Box>
  </ButtonBase>
}

export default PublicBookItem
