import { useEffect, useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Alert from '@mui/material/Alert'
import TextField from '@mui/material/TextField'
import InputAdornment from '@mui/material/InputAdornment'
import Chip from '@mui/material/Chip'
import SearchIcon from '@mui/icons-material/Search'
import PublicBookItem from './PublicBookItem'
import AddBookSlot from './AddBookSlot'
import ShelfSkeleton from './ShelfSkeleton'
import { SHELF_SX } from './shelfStyle'
import CATEGORIES from '../utils/categories'
import { getPublicUserBooks } from '../api'

// 한 번에 24칸씩 보여 줌 (서가 한 줄 8칸 x 3줄)
// 맨 앞에 새 책 꽂기 칸이 있어서 처음엔 23권, 더 보기를 누를 때마다 24권씩 더 -> 새 책 칸 포함 24, 48, 72칸 ...
const PAGE_SIZE = 24

// 서버에서 한 번에 받는 권수 (백엔드 최대 100)
const FETCH_SIZE = 100

// 공개 서재 전체 받기
// 백엔드(명세 4.8)는 page, size만 받고 검색어, 카테고리로 거르지 못해서 전부 받은 뒤 화면에서 거름
// (백엔드에 keyword, category 조건이 생기면 그때 서버에서 거르도록 바꾸기)
async function fetchAllPublic() {
  const all = []
  for (let page = 0; ; page++) {
    const data = await getPublicUserBooks({ page, size: FETCH_SIZE })
    all.push(...data.content)
    if (!data.hasNext) return all
  }
}

// 검색 비교: 제목, 저자, 내용, 닉네임에 검색어가 들어 있는지 (대소문자 무시)
function matchesSearch(item, search) {
  const word = search.trim().toLowerCase()
  if (!word) return true
  return [item.title, item.author, item.content, item.displayName].some((text) => (text ?? '').toLowerCase().includes(word))
}

// 메인(홈): 공개 서재 (명세 4.8 GET /user-books/public)
// - 모든 회원의 읽는 중, 완독 책과 리뷰를 최신순으로. 검색창, 카테고리 탭으로 거르고 24칸씩 더 보기
// - isMine(item): 내 서재의 책인지 (App이 내 서재 목록으로 판단)
// - onSelect(item): 책을 누르면 (내 책이면 내 서재 상세, 아니면 읽기 전용 상세)
// - onOpenMember(memberId): 작성자 이름을 누르면 (그 회원의 서재로)
// - onCreate(): 서가 맨 앞의 '새 책 꽂기'를 누르면 (내 서재와 같은 책 찾기 화면으로)
function PublicShelf({ isMine, onSelect, onOpenMember, onCreate }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('전체')
  const [pages, setPages] = useState(1) // 펼친 페이지 수 (보이는 칸 = pages x 24, 새 책 칸 포함)

  // 처음 한 번: 공개 서재 전체 불러오기
  useEffect(() => {
    let active = true // 화면이 사라진 뒤 늦게 온 응답은 무시
    async function load() {
      try {
        const data = await fetchAllPublic()
        if (active) setItems(data)
      } catch {
        if (active) setError('공개 서재를 불러오지 못했습니다. 서버 연결을 확인해 주세요.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [])

  // 검색어나 카테고리를 바꾸면 처음 24칸부터 다시
  function handleSearch(value) { setSearch(value); setPages(1) }
  function handleCategory(value) { setCategory(value); setPages(1) }

  const searched = items.filter((item) => matchesSearch(item, search))
  const filtered = category === '전체' ? searched : searched.filter((item) => item.category === category)
  const countOf = (value) => value === '전체' ? searched.length : searched.filter((item) => item.category === value).length
  // 화면에 꽂을 책: 새 책 칸을 빼고 pages x 24 - 1권까지
  const shown = filtered.slice(0, pages * PAGE_SIZE - 1)

  return <Box>
    {/* 검색창 + 카테고리 탭 (서가와 같은 가운데 축) */}
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5, mb: 4 }}>
      <TextField
        value={search}
        onChange={(event) => handleSearch(event.target.value)}
        placeholder="제목, 저자, 내용, 닉네임으로 검색"
        size="small"
        sx={{ width: '100%', maxWidth: 420, '& .MuiOutlinedInput-root': { borderRadius: 999, bgcolor: 'background.paper' } }}
        slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> } }}
      />
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 1 }}>
        {['전체', ...CATEGORIES].map((item) => <Chip
          key={item} clickable
          label={<>{item}<Box component="span" sx={{ ml: 0.75, opacity: 0.7, fontWeight: 400 }}>{loading ? '' : countOf(item)}</Box></>}
          color="primary" variant={category === item ? 'filled' : 'outlined'}
          onClick={() => handleCategory(item)}
          sx={{ fontWeight: 700, bgcolor: category === item ? undefined : 'background.paper' }}
        />)}
      </Box>
    </Box>

    {/* 상태별 화면: 로딩(스켈레톤 서가) -> 에러 -> (빈 목록 안내 +) 서가 */}
    {loading
      ? <ShelfSkeleton count={PAGE_SIZE} label="모두의 서재를 불러오는 중" />
      : error
      ? <Alert severity="error" sx={{ maxWidth: 600, mx: 'auto' }}>{error}</Alert>
      : <>
        {filtered.length === 0 && <Typography color="text.secondary" sx={{ textAlign: 'center', mb: 2 }}>
          {search.trim() || category !== '전체' ? '조건에 맞는 리뷰가 없어요.' : '아직 공개된 리뷰가 없어요. 첫 책을 꽂아 보세요.'}
        </Typography>}
        <Box sx={SHELF_SX}>
          {/* 맨 앞 칸: 새 책 꽂기 (최신순 목록이라 앞에 둠) */}
          <AddBookSlot onCreate={onCreate} />
          {shown.map((item) => <PublicBookItem key={item.userBookId} item={item} mine={isMine(item)} onSelect={onSelect} onOpenMember={onOpenMember} />)}
        </Box>
        {filtered.length > shown.length && <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
          <Button variant="outlined" onClick={() => setPages((current) => current + 1)}>
            더 보기 ({shown.length} / {filtered.length})
          </Button>
        </Box>}
      </>}
  </Box>
}

export default PublicShelf
