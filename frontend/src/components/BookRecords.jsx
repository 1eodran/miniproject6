import { useEffect, useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Alert from '@mui/material/Alert'
import { getBookCalendars } from '../api'
import formatDate, { formatMinutes } from '../utils/formatDate'

const PREVIEW_COUNT = 3 // 처음에 보여 줄 기록 수 (나머지는 '모두 보기')

// 책 상세의 독서 기록: 합계 + 최근 기록 목록 (명세 7.2)
// - userBookId: 기록을 불러올 서재 책 번호
function BookRecords({ userBookId }) {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    let active = true // 다른 책으로 바뀐 뒤 늦게 온 응답은 무시
    async function load() {
      setLoading(true)
      setError('')
      try {
        const list = await getBookCalendars(userBookId)
        if (active) setRecords(list)
      } catch {
        if (active) setError('독서 기록을 불러오지 못했습니다. 서버 연결을 확인해 주세요.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [userBookId])

  // 합계 (명세 6.3의 stats와 같은 값: 기록 수, 총 쪽수, 총 시간, 마지막으로 읽은 날)
  const totalPages = records.reduce((sum, record) => sum + record.pagesRead, 0)
  const totalMinutes = records.reduce((sum, record) => sum + record.readingMinutes, 0)
  const lastReadDate = records[0]?.readingDate // 최근순이라 첫 번째가 마지막으로 읽은 날
  const shown = showAll ? records : records.slice(0, PREVIEW_COUNT)

  return <Box sx={{ mt: 3 }}>
    <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700, mb: 1 }}>독서 기록</Typography>
    {loading
      ? <CircularProgress size={22} />
      : error
      ? <Alert severity="error">{error}</Alert>
      : records.length === 0
      ? <Typography variant="body2" color="text.secondary">아직 기록이 없어요. 캘린더에서 읽은 만큼 남겨 보세요.</Typography>
      : <>
        <Typography variant="body2" sx={{ mb: 1.5 }}>
          {records.length}번 기록, <b>{totalPages}</b>쪽{totalMinutes ? `, ${formatMinutes(totalMinutes)}` : ''}
          <Typography component="span" variant="body2" color="text.secondary"> (마지막 {formatDate(lastReadDate)})</Typography>
        </Typography>
        <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, display: 'flex', flexDirection: 'column', gap: 1 }}>
          {shown.map((record) => <Box component="li" key={record.calendarId} sx={{ borderLeft: 3, borderColor: 'primary.light', pl: 1.5 }}>
            <Typography variant="body2">
              <b>{formatDate(record.readingDate)}</b> {record.pagesRead}쪽{record.readingMinutes ? `, ${formatMinutes(record.readingMinutes)}` : ''}
            </Typography>
            {record.memo && <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{record.memo}</Typography>}
          </Box>)}
        </Box>
        {records.length > PREVIEW_COUNT && <Button size="small" onClick={() => setShowAll(!showAll)} sx={{ mt: 1 }}>
          {showAll ? '접기' : `모두 보기 (${records.length})`}
        </Button>}
      </>}
  </Box>
}

export default BookRecords