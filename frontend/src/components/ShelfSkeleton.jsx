import Box from '@mui/material/Box'
import Skeleton from '@mui/material/Skeleton'
import { SHELF_SX } from './shelfStyle'

// 불러오는 동안 보여 줄 빈 책 한 권 (BookItem, PublicBookItem과 같은 크기: 위 여백 24 + 표지 120x180 + 선반 16 + 이름표 두 줄)
export function BookItemSkeleton() {
  return <Box aria-hidden="true" sx={{ width: 124, height: 280, pt: 3, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
    <Skeleton variant="rectangular" width={120} height={180} sx={{ borderRadius: '2px 6px 6px 2px' }} />
    <Box sx={{ mt: 2, width: 120, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <Skeleton variant="text" width="85%" sx={{ fontSize: 13 }} />
      <Skeleton variant="text" width="50%" sx={{ fontSize: 12 }} />
    </Box>
  </Box>
}

// 빈 책이 꽂힌 서가 (화면 낭독기에는 label로 불러오는 중이라고 알림)
// - count: 빈 책 수, label: 예) '내 서재를 불러오는 중'
function ShelfSkeleton({ count = 10, label }) {
  return <Box sx={SHELF_SX} role="status" aria-busy="true" aria-label={label}>
    {Array.from({ length: count }, (_, index) => <BookItemSkeleton key={index} />)}
  </Box>
}

export default ShelfSkeleton
