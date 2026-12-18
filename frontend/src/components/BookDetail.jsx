import { useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Rating from '@mui/material/Rating'
import Divider from '@mui/material/Divider'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import CircularProgress from '@mui/material/CircularProgress'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogActions from '@mui/material/DialogActions'
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import OpenBook from './OpenBook'
import BookCover from './BookCover'
import BookRecords from './BookRecords'
import formatDate from '../utils/formatDate'
import READING_STATUSES from '../utils/readingStatus'

const QUALITIES = [
  { value: 'low', label: '낮음 (빠름)' },
  { value: 'medium', label: '보통' },
  { value: 'high', label: '높음 (느림)' },
]

// 도서 상세 화면: 펼친 책 (왼쪽: 표지 + AI 표지 생성 / 오른쪽: 정보 + 독서 상태 바꾸기 + 수정/삭제)
// - onStatusChange(readingStatus): 독서 상태 버튼을 눌렀을 때 (App이 서버에 저장)
// - statusSaving: 독서 상태를 저장하는 중 -> 이 화면의 버튼을 모두 잠금
function BookDetail({ book, onEdit, onDelete, onGenerateCover, coverBusy, generating, onStatusChange, statusSaving }) {
  const [quality, setQuality] = useState('medium')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [rereadOpen, setRereadOpen] = useState(false) // 완독 -> 읽는 중으로 바꿀지 묻는 중
  const busy = generating || statusSaving // 이 책에서 저장 중인 일이 있으면 수정, 삭제를 잠금
  const hasRecords = (book.stats?.recordCount ?? 0) > 0 // 독서 기록이 있으면 읽고 싶은 책으로 못 되돌림 (명세 422)

  // 상태 버튼: 같은 칸을 다시 누르면(null) 무시. 완독 -> 읽는 중은 완독일이 지워지므로 한 번 물어봄
  function handleStatusClick(event, next) {
    if (!next || next === book.readingStatus) return
    if (book.readingStatus === 'COMPLETED' && next === 'READING') setRereadOpen(true)
    else onStatusChange(next)
  }

  const left = <>
    <BookCover book={book} width={220} />
    <TextField select size="small" label="표지 품질" value={quality} onChange={(event) => setQuality(event.target.value)} disabled={coverBusy || statusSaving} sx={{ width: 220 }}>
      {QUALITIES.map((item) => <MenuItem key={item.value} value={item.value}>{item.label}</MenuItem>)}
    </TextField>
    <Button
      variant="contained" color="secondary" sx={{ width: 220 }}
      startIcon={generating ? <CircularProgress size={18} color="inherit" /> : <AutoAwesomeIcon />}
      onClick={() => onGenerateCover(quality)} disabled={coverBusy || statusSaving}
    >
      {generating ? '표지 그리는 중...' : book.coverImageUrl ? 'AI 표지 다시 만들기' : 'AI 표지 만들기'}
    </Button>
    <Typography variant="caption" color="text.secondary">생성할 때마다 OpenAI 사용 요금이 듭니다.</Typography>
  </>

  const right = <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
    <Typography variant="h4" component="h1">{book.title}</Typography>
    <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1, mt: 1 }}>
      {book.author && <Typography color="text.secondary">{book.author}</Typography>}
      {book.category && <Chip label={book.category} size="small" color="primary" variant="outlined" />}
      {/* 독서 상태: 셋 중 하나만 고름. 누르면 바로 저장 (저장 중이거나 표지를 만드는 중이면 잠금) */}
      <ToggleButtonGroup
        exclusive size="small" value={book.readingStatus ?? null} onChange={handleStatusClick}
        disabled={statusSaving || coverBusy} aria-label="독서 상태"
      >
        {READING_STATUSES.map((item) => {
          const locked = item.value === 'WANT_TO_READ' && hasRecords && book.readingStatus !== 'WANT_TO_READ'
          return <ToggleButton
            key={item.value} value={item.value} disabled={locked || statusSaving || coverBusy}
            title={locked ? '독서 기록이 있는 책은 읽고 싶은 책으로 되돌릴 수 없어요.' : undefined}
            sx={{
              px: 1.25, py: 0.25, fontSize: 13, fontWeight: 700, lineHeight: 1.6,
              '&.Mui-selected, &.Mui-selected:hover': { bgcolor: item.color, color: '#fff' },
              '&.Mui-disabled': { pointerEvents: 'auto', cursor: 'not-allowed' }, // 잠긴 칸에도 안내(title)가 보이게
            }}
          >{item.label}</ToggleButton>
        })}
      </ToggleButtonGroup>
      {statusSaving && <CircularProgress size={18} aria-label="독서 상태 저장 중" />}
      {book.rating ? <Rating value={book.rating} readOnly sx={{ color: 'secondary.main', '& .MuiRating-iconEmpty': { color: '#d6d3cc' } }} /> : null}
    </Box>
    <Divider sx={{ my: 2 }} />
    <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', lineHeight: 1.8, flex: 1 }}>{book.content}</Typography>
    {/* 이 책의 독서 기록 (캘린더에서 남긴 기록) */}
    <BookRecords userBookId={book.userBookId} />
    {/* 읽은 기간 (시작일이 있을 때만) */}
    {book.startedAt && <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>
      읽기 시작 {formatDate(book.startedAt)}{book.completedAt && <> · 완독 {formatDate(book.completedAt)}</>}
    </Typography>}
    <Typography variant="caption" color="text.secondary" sx={{ mt: book.startedAt ? 0.5 : 3 }}>
      등록 {formatDate(book.createdAt)} · 수정 {formatDate(book.updatedAt)}
    </Typography>
    <Box sx={{ display: 'flex', gap: 1, mt: 2, justifyContent: 'flex-end' }}>
      <Button variant="outlined" startIcon={<EditIcon />} onClick={onEdit} disabled={busy}>수정</Button>
      <Button variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={() => setConfirmOpen(true)} disabled={busy}>삭제</Button>
    </Box>
  </Box>

  return <>
    <OpenBook left={left} right={right} />
    <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
      <DialogTitle>도서를 삭제할까요?</DialogTitle>
      <DialogContent>
        <DialogContentText>「{book.title}」을(를) 서가에서 삭제합니다. 되돌릴 수 없어요.</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setConfirmOpen(false)}>취소</Button>
        <Button color="error" variant="contained" onClick={() => { setConfirmOpen(false); onDelete() }}>삭제</Button>
      </DialogActions>
    </Dialog>
    {/* 완독 -> 읽는 중 (다시 읽기) 확인 */}
    <Dialog open={rereadOpen} onClose={() => setRereadOpen(false)}>
      <DialogTitle>다시 읽는 중으로 바꿀까요?</DialogTitle>
      <DialogContent>
        <DialogContentText>완독일({formatDate(book.completedAt)})이 지워지고, 다시 완독하면 그날로 새로 기록돼요.</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setRereadOpen(false)}>취소</Button>
        <Button variant="contained" onClick={() => { setRereadOpen(false); onStatusChange('READING') }}>바꾸기</Button>
      </DialogActions>
    </Dialog>
  </>
}

export default BookDetail
