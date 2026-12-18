import { useEffect, useState } from 'react'
import Box from '@mui/material/Box'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import ButtonBase from '@mui/material/ButtonBase'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import InputAdornment from '@mui/material/InputAdornment'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import SearchIcon from '@mui/icons-material/Search'
import BookCover from './BookCover'
import { SHELF_BACKGROUND } from './BookList'
import CATEGORIES from '../utils/categories'
import { searchBooks } from '../api'

const PAGE_SIZE = 20

// 검색 조건을 API 형식으로 ('전체', 빈 검색어는 보내지 않음)
function toConditions(keyword, category) {
    return { keyword: keyword || undefined, category: category === '전체' ? undefined : category }
}

// 전체 도서의 책 1권 (BookItem과 같은 높이 구조: 위 여백 24 + 책 180 + 선반 16 + 이름표 60 = 280)
// 명세의 GET /books에는 표지, 별점이 없어서 기본 표지 + 제목, 저자만 보여 줌
function CatalogItem({ book, onSelect }) {
    return <ButtonBase
        onClick={() => onSelect(book.bookId)}
        aria-label={book.title + '보기'}
        sx={{
            width: 124, height: 280, pt: 3, flexDirection: 'column', justifyContent: 'flex-start',
            '& .cover': { transition: 'transform .2s' },
            '&:hover .cover, &:focus-visible .cover': { transform: 'translateY(-10px)' },
        }}
    >
        <Box className='cover'><BookCover book={book} width={120} /></Box>
        <Box sx={{ mt: 2, width: 120, height: 60, textAlign: 'center', pt: 0.25 }}>
            <Typography noWrap sx={{ fontSize: 13, fontWeight: 700, lineHeight: 1.4 }}>{book.title}</Typography>
            <Typography noWrap variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.4 }}>{book.author}</Typography>
        </Box>
    </ButtonBase>
}

// 메인: 전체 도서 (GET /books)
// - 페이지 단위로 받아서 검색, 카테고리는 서버에 맡김 (내 서재처럼 화면에서 거르지 않음)
// - 처음 20권, '더 보기'를 누르면 다음 20권을 이어 붙임
function CatalogList({ onSelect }) {
    const [input, setInput] = useState('') // 검색창에 입력 중인 글자
    const [keyword, setKeyword] = useState('') // 실제로 검색할 글자 (입력이 0.3초 멈추면 반영)
    const [category, setCategory] = useState('전체')
    const [result, setResult] = useState({ content: [], page: 0, totalElements: 0, hasNext: false })
    const [loading, setLoading] = useState(true)
    const [loadingMore, setLoadingMore] = useState(false)
    const [error, setError] = useState('')

    // 글자를 칠 때마다 요청하지 않도록, 입력이 0.3초 멈추면 검색어로 반영
    useEffect(() => {
        const timer = setTimeout(() => setKeyword(input.trim()), 300)
        return () => clearTimeout(timer)
    }, [input])

    // 검색어, 카테고리가 바뀌면 첫 페이지부터 다시 불러오기
    useEffect(() => {
        let active = true // 조건이 또 바뀐 뒤 늦게 온 응답은 무시
        async function load() {
            setLoading(true)
            setError('')
            try {
                const data = await searchBooks({ ...toConditions(keyword, category), page: 0, size: PAGE_SIZE })
                if (active) setResult(data)
            } catch {
                if (active) setError('도서 목록을 불러오지 못했습니다. 서버 연결을 확인해 주세요.')
            } finally {
                if (active) setLoading(false)
            }
        }
        load()
        return () => { active = false }
    }, [keyword, category])

    // 더 보기: 다음 페이지를 받아서 지금 목록 뒤에 이어 붙임
    async function handleMore() {
        setLoadingMore(true)
        try {
            const data = await searchBooks({ ...toConditions(keyword, category), page: result.page + 1, size: PAGE_SIZE })
            setResult((current) => ({ ...data, content: [...current.content, ...data.content] }))
        } catch {
            setError('도서 목록을 더 불러오지 못했습니다. 서버 연결을 확인해 주세요.')
        } finally {
            setLoadingMore(false)
        }
    }

    return <Box>
        {/* 검색창 + 카테고리 (내 서재와 같은 가운데 축) */}
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5, mb: 4 }}>
            <TextField
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="제목 또는 저자로 검색"
                size="small"
                sx={{ width: '100%', maxWidth: 420, '& .MuiOutlinedInput-root': { borderRadius: 999, bgcolor: 'background.paper' } }}
                slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> } }}
            />
            <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 1 }}>
                {['전체', ...CATEGORIES].map((item) => <Chip
                    key={item} label={item} clickable
                    color="primary" variant={category === item ? 'filled' : 'outlined'}
                    onClick={() => setCategory(item)}
                    sx={{ fontWeight: 700, bgcolor: category === item ? undefined : 'background.paper' }}
                />)}
            </Box>
            {!loading && !error && <Typography variant="body2" color="text.secondary">총 {result.totalElements}권</Typography>}
        </Box>

        {/* 상태별 화면: 로딩 -> 에러 -> 빈 결과 -> 서가 */}
        {loading
            ? <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>
            : error && result.content.length === 0
                ? <Alert severity="error" sx={{ maxWidth: 600, mx: 'auto' }}>{error}</Alert>
                : result.content.length === 0
                    ? <Typography color="text.secondary" sx={{ textAlign: 'center', py: 6 }}>조건에 맞는 책이 없어요.</Typography>
                    : <>
                        <Box sx={{
                            display: 'grid', gridTemplateColumns: 'repeat(auto-fill, 124px)', justifyContent: 'center', columnGap: 1, px: 1,
                            background: SHELF_BACKGROUND, borderRadius: 1,
                        }}>
                            {result.content.map((book) => <CatalogItem key={book.bookId} book={book} onSelect={onSelect} />)}
                        </Box>
                        {/* 더 보기 중 실패하면 목록은 두고 안내만 */}
                        {error && <Alert severity="error" sx={{ maxWidth: 600, mx: 'auto', mt: 2 }}>{error}</Alert>}
                        {result.hasNext && <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
                            <Button
                                variant="outlined" onClick={handleMore} disabled={loadingMore}
                                startIcon={loadingMore ? <CircularProgress size={16} color="inherit" /> : null}
                            >
                                {loadingMore ? '불러오는 중...' : `더 보기 (${result.content.length} / ${result.totalElements})`}
                            </Button>
                        </Box>}
                    </>}
    </Box>
}

export default CatalogList