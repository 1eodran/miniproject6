// 서가 공통 스타일 (내 서재, 모두의 서재, 회원 서재, 불러오는 중 스켈레톤)

// 선반 한 칸 높이 280px 중 책 바로 아래(204~220px)에 나무 선반을 그림 (BookItem 높이와 맞춤)
export const SHELF_BACKGROUND = 'repeating-linear-gradient(to bottom, transparent 0 204px, #e2cfae 204px 212px, #cdb18a 212px 220px, rgba(27,42,74,.08) 220px 224px, transparent 224px 280px)'

// 서가: 124px 칸 묶음은 가운데, 책은 왼쪽부터 채움 (마지막 줄도 왼쪽에 붙음)
export const SHELF_SX = {
  display: 'grid', gridTemplateColumns: 'repeat(auto-fill, 124px)', justifyContent: 'center', columnGap: 1, px: 1,
  background: SHELF_BACKGROUND, borderRadius: 1,
}
