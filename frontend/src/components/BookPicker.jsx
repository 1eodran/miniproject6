import { useEffect, useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import InputAdornment from '@mui/material/InputAdornment'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Alert from '@mui/material/Alert'
import Divider from '@mui/material/Divider'
import List from '@mui/material/List'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemText from '@mui/material/ListItemText'
import SearchIcon from '@mui/icons-material/Search'
import EditNoteIcon from '@mui/icons-material/EditNote'
import OpenBook from './OpenBook'
import Logo from './Logo'
import { searchBooks } from '../api'

const PAGE_SIZE = 10

// 새 책 꽂기 1단계: 전체 도서에서 꽂을 책 찾기 (명세 9.6 흐름)
// - 결과에서 고르면 onPick(bookId) -> App이 내 서재에 있으면 상세로, 없으면 꽂기 폼으로
// - 찾는 책이 없으면 onManual() -> 직접 입력 폼 (명세 newBook)
function BookPicker({ onPick, onManual, onCancel }) {
  const [input, setInput] = useState('') // 검색창에 입력 중인 글자
  const [keyword, setKeyword] = useState('') // 실제로 검색할 글자 (입력이 0.3초 멈추면 반영)
  const [result, setResult] = useState({ content: [], page: 0, totalElements: 0, hasNext: false })
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')

  // 입력이 0.3초 멈추면 검색어로 반영
  useEffect(() => {
    const timer = setTimeout(() => setKeyword(input.trim()), 300)
    return () => clearTimeout(timer)
  }, [input])

  // 검색어가 바뀌면 첫 페이지부터 검색 (검색어가 없으면 검색하지 않음)
  useEffect(() => {
    if (!keyword) return
    let active = true // 검색어가 또 바뀐 뒤 늦게 온 응답은 무시
    async function load() {
      setLoading(true)
      setError('')
      try {
        const data = await searchBooks({ keyword, page: 0, size: PAGE_SIZE })
        if (active) setResult(data)
      } catch {
        if (active) setError('도서를 검색하지 못했습니다. 서버 연결을 확인해 주세요.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [keyword])

  // 더 보기: 다음 페이지를 이어 붙임
  async function handleMore() {
    setLoadingMore(true)
    try {
      const data = await searchBooks({ keyword, page: result.page + 1, size: PAGE_SIZE })
      setResult((current) => ({ ...data, content: [...current.content, ...data.content] }))
    } catch {
      setError('도서를 더 불러오지 못했습니다. 서버 연결을 확인해 주세요.')
    } finally {
      setLoadingMore(false)
    }
  }

  const left = <Box sx={{ my: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5, textAlign: 'center' }}>
    <Logo size={72} />
    <Typography variant="h5" component="p" color="primary">새 책 꽂기</Typography>
    <Typography color="text.secondary" sx={{ wordBreak: 'keep-all' }}>
      1. 전체 도서에서 책을 찾아 고르고<br />2. 독서 상태와 별점, 리뷰를 남겨요.
    </Typography>
    <Typography variant="caption" color="text.secondary" sx={{ wordBreak: 'keep-all' }}>
      이미 있는 책을 고르면 같은 책의 리뷰가 한곳에 모여요.
    </Typography>
  </Box>

  // 검색 결과 영역: 검색 전 안내 -> 로딩 -> 에러 -> 빈 결과 -> 목록
  let resultArea
  if (!keyword) {
    resultArea = <Typography color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>제목이나 저자로 먼저 찾아보세요.</Typography>
  } else if (loading) {
    resultArea = <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>
  } else if (error && result.content.length === 0) {
    resultArea = <Alert severity="error">{error}</Alert>
  } else if (result.content.length === 0) {
    resultArea = <Typography color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>검색 결과가 없어요. 아래에서 직접 입력할 수 있어요.</Typography>
  } else {
    resultArea = <>
      <Typography variant="body2" color="text.secondary">검색 결과 {result.totalElements}권</Typography>
      <List dense sx={{ border: 1, borderColor: 'divider', borderRadius: 1, maxHeight: 360, overflowY: 'auto', py: 0 }}>
        {result.content.map((book) => <ListItemButton key={book.bookId} onClick={() => onPick(book.bookId)} divider>
          <ListItemText
            primary={book.title}
            secondary={book.author}
            slotProps={{ primary: { sx: { fontWeight: 700 } } }}
          />
          <Chip label={book.category} size="small" color="primary" variant="outlined" sx={{ ml: 1 }} />
        </ListItemButton>)}
      </List>
      {error && <Alert severity="error">{error}</Alert>}
      {result.hasNext && <Button onClick={handleMore} disabled={loadingMore} sx={{ alignSelf: 'center' }}>
        {loadingMore ? '불러오는 중...' : `더 보기 (${result.content.length} / ${result.totalElements})`}
      </Button>}
    </>
  }

  const right = <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
    <Typography variant="h5" component="h1">어떤 책을 꽂을까요?</Typography>
    <TextField
      autoFocus
      value={input}
      onChange={(event) => setInput(event.target.value)}
      placeholder="제목 또는 저자로 검색"
      size="small"
      slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> } }}
    />
    {resultArea}
    <Divider />
    <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
      <Typography variant="body2" color="text.secondary" sx={{ flexGrow: 1 }}>찾는 책이 없나요?</Typography>
      <Button onClick={onCancel}>취소</Button>
      <Button variant="outlined" startIcon={<EditNoteIcon />} onClick={onManual}>직접 입력하기</Button>
    </Box>
  </Box>

  return <OpenBook left={left} right={right} />
}

export default BookPicker