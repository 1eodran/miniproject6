import { useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import Rating from '@mui/material/Rating'
import Button from '@mui/material/Button'
import FormHelperText from '@mui/material/FormHelperText'
import OpenBook from './OpenBook'
import BookCover from './BookCover'
import CATEGORIES from '../utils/categories'
import { normalizeIsbn } from '../utils/isbn'
import READING_STATUSES from '../utils/readingStatus'
import { localToday } from '../utils/formatDate'

const TITLE_MAX = 100
const AUTHOR_MAX = 100
const CONTENT_MIN = 10
const CONTENT_MAX = 1000

// 등록/수정 폼: 펼친 책 (왼쪽: 표지 미리보기 / 오른쪽: 입력칸)
// 입력 state는 폼 안에, 저장은 App에 알리기
// - book: 수정할 서재 항목 (없으면 새로 등록). 수정할 때는 독서 상태, 별점, 리뷰만 고칠 수 있음
// - catalogBook: 전체 도서에서 고른 책. 있으면 제목, 저자, 카테고리는 고칠 수 없고 독서 상태, 별점, 리뷰만 입력
// - 둘 다 없으면: 찾는 책이 없어서 직접 입력 (제목, 저자, 카테고리도 입력)
function BookForm({ book, catalogBook, onSubmit, onCancel }) {
  const locked = Boolean(catalogBook)
  const editing = Boolean(book)
  // 제목, 저자, 카테고리를 고칠 수 없는 경우: 고른 책이거나 수정 중 (명세: 공통 도서 정보는 수정 불가)
  const bookInfoFixed = locked || editing
  const source = catalogBook ?? book // 제목, 저자, 카테고리를 채울 책
  const [form, setForm] = useState({
    title: source?.title || '',
    author: source?.author || '',
    isbn: source?.isbn || '', // 선택 입력. 고른 책, 수정 중인 책은 그 책의 ISBN을 보여 주기만 함
    content: book?.content || '',
    coverImageUrl: book?.coverImageUrl || '', // 표지 미리보기용 (저장할 때는 보내지 않음)
    rating: book?.rating || '',
    category: source?.category || '',
    readingStatus: book?.readingStatus || 'WANT_TO_READ', // 새로 꽂을 때는 읽고 싶은 책부터 (항상 상태를 보내므로 서버 기본값 COMPLETED는 쓰지 않음)
    // 읽은 날짜 ('YYYY-MM-DD', 비우면 서버가 상태에 맞춰 채움: 새로 꽂으면 오늘, 고칠 때는 지금 날짜 그대로)
    startedAt: book?.startedAt || '',
    completedAt: book?.completedAt || '',
  })
  const today = localToday()

  const [errors, setErrors] = useState({})

  function validate(values) {
    const newErrors = {}
    // 고른 책이나 수정 중인 책의 제목, 저자, 카테고리는 고칠 수 없어서 검사하지 않음
    if (!bookInfoFixed) {
      if (!values.title.trim()) newErrors.title = '제목을 입력하세요.'
      else if (values.title.trim().length > TITLE_MAX) newErrors.title = `제목은 ${TITLE_MAX}자 이하로 입력하세요.`
      if (!values.author.trim()) newErrors.author = '저자를 입력하세요.'
      else if (values.author.trim().length > AUTHOR_MAX) newErrors.author = `저자는 ${AUTHOR_MAX}자 이하로 입력하세요.`
      if (!values.category) newErrors.category = '카테고리를 선택하세요.'
      if (values.isbn.trim() && !normalizeIsbn(values.isbn)) newErrors.isbn = 'ISBN이 올바르지 않아요. 10자리 또는 13자리 번호를 확인해 주세요.'
    }
    if (!values.rating) newErrors.rating = '별점을 선택하세요.'
    if (!values.content.trim()) newErrors.content = '내용을 입력하세요.'
    else if (values.content.trim().length < CONTENT_MIN) newErrors.content = '내용을 10자 이상 입력하세요.'
    else if (values.content.trim().length > CONTENT_MAX) newErrors.content = '내용을 1000자 이하 입력하세요.'
    // 읽은 날짜 (명세 6.4): 오늘까지만, 완독한 날은 시작한 날보다 빠를 수 없음
    if (values.startedAt > today) newErrors.startedAt = '오늘 이후 날짜는 고를 수 없어요.'
    if (values.completedAt > today) newErrors.completedAt = '오늘 이후 날짜는 고를 수 없어요.'
    else if (values.startedAt && values.completedAt && values.completedAt < values.startedAt) newErrors.completedAt = '완독한 날은 읽기 시작한 날보다 빠를 수 없어요.'
    return newErrors
  }

  // 입력값 변경 + 해당 필드 에러 해제
  function handleChange(name, value) {
    setForm({ ...form, [name]: value })
    if (errors[name]) setErrors({ ...errors, [name]: '' })
  }

  // 독서 상태를 바꾸면 그 상태에 없는 날짜는 비움
  // - 읽고 싶은 책: 날짜 없음 / 읽는 중: 완독한 날 없음, 완독한 책을 다시 읽으면(재독) 시작한 날도 새로
  function handleStatusChange(value) {
    const next = { ...form, readingStatus: value }
    if (value === 'WANT_TO_READ') Object.assign(next, { startedAt: '', completedAt: '' })
    if (value === 'READING') {
      next.completedAt = ''
      if (book?.readingStatus === 'COMPLETED') next.startedAt = ''
    }
    setForm(next)
    setErrors({ ...errors, startedAt: '', completedAt: '' })
  }


  function handleSubmit(event) {
    event.preventDefault()
    const newErrors = validate(form)
    setErrors(newErrors)
    const errorFields = Object.keys(newErrors)
    if (errorFields.length > 0) {
      document.getElementById(errorFields[0])?.focus() // 첫 번째 에러 칸으로 이동
      return
    }
    onSubmit(form)
  }

  const left = <>
    <Typography variant="overline" color="text.secondary">표지 미리보기</Typography>
    <BookCover book={form} width={220} />
    <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
      저장한 뒤 상세 화면에서 AI 표지를 만들 수 있어요.
    </Typography>
  </>

  const right = <Box component="form" noValidate onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
    <Typography variant="h5" component="h1">{book ? '책 정보 고치기' : '새 책 꽂기'}</Typography>
    {locked && <Typography variant="body2" color="text.secondary">
      전체 도서에서 고른 책이에요. 독서 상태와 별점, 리뷰를 남기고 꽂아 주세요.
    </Typography>}
    {editing && <Typography variant="body2" color="text.secondary">
      제목, 저자, 카테고리는 모든 회원이 함께 쓰는 정보라 고칠 수 없어요.
    </Typography>}
    {!book && !locked && <Typography variant="body2" color="text.secondary">
      검색에 없는 책을 직접 입력해요. 입력한 책은 전체 도서에도 추가돼요.
    </Typography>}
    <TextField
      id="title" label="제목" required value={form.title} disabled={bookInfoFixed}
      onChange={(event) => handleChange('title', event.target.value)}
      error={!!errors.title} helperText={errors.title}
    />
    <TextField
      id="author" label="저자" required value={form.author} disabled={bookInfoFixed}
      onChange={(event) => handleChange('author', event.target.value)}
      error={!!errors.author} helperText={errors.author}
    />
    <TextField
      id="isbn" label="ISBN" value={form.isbn} disabled={bookInfoFixed}
      onChange={(event) => handleChange('isbn', event.target.value)}
      error={!!errors.isbn}
      helperText={errors.isbn || (bookInfoFixed ? ' ' : '선택 입력이에요. 10자리, 13자리 모두 되고 하이픈(-)은 있어도 돼요.')}
      slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 20 } }}
    />
    <TextField
      id="category" select label="카테고리" required value={form.category} disabled={bookInfoFixed}
      onChange={(event) => handleChange('category', event.target.value)}
      error={!!errors.category} helperText={errors.category}
    >
      {CATEGORIES.map((category) => <MenuItem key={category} value={category}>{category}</MenuItem>)}
    </TextField>
    <TextField
      id="readingStatus" select label="독서 상태" value={form.readingStatus}
      onChange={(event) => handleStatusChange(event.target.value)}
    >
      {READING_STATUSES.map((status) => <MenuItem key={status.value} value={status.value}>{status.label}</MenuItem>)}
    </TextField>
    {/* 읽은 날짜: 읽는 중이면 시작한 날, 완독이면 시작한 날 + 완독한 날 (비우면 자동) */}
    {form.readingStatus !== 'WANT_TO_READ' && <Box sx={{ display: 'flex', gap: 2 }}>
      <TextField
        id="startedAt" type="date" label="읽기 시작한 날" value={form.startedAt} sx={{ flex: 1 }}
        onChange={(event) => handleChange('startedAt', event.target.value)}
        error={!!errors.startedAt} helperText={errors.startedAt || '비워 두면 자동으로 채워져요.'}
        slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: today } }}
      />
      {form.readingStatus === 'COMPLETED' && <TextField
        id="completedAt" type="date" label="완독한 날" value={form.completedAt} sx={{ flex: 1 }}
        onChange={(event) => handleChange('completedAt', event.target.value)}
        error={!!errors.completedAt} helperText={errors.completedAt || '비워 두면 오늘로 채워져요.'}
        slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: today, min: form.startedAt || undefined } }}
      />}
    </Box>}
    <Box id="rating" tabIndex={-1} sx={{ outline: 'none' }}>
      <Typography component="legend" variant="body2" color={errors.rating ? 'error' : 'text.secondary'}>별점 *</Typography>
      <Rating
        name="rating" size="large" value={Number(form.rating) || null}
        sx={{ color: 'secondary.main', '& .MuiRating-iconEmpty': { color: '#d6d3cc' } }}
        onChange={(event, value) => handleChange('rating', value || '')}
      />
      {errors.rating && <FormHelperText error>{errors.rating}</FormHelperText>}
    </Box>
    <TextField
      id="content" label="내용" required multiline minRows={6} value={form.content}
      onChange={(event) => handleChange('content', event.target.value)}
      error={!!errors.content}
      helperText={errors.content || `${form.content.length} / ${CONTENT_MAX}`}
      slotProps={{ htmlInput: { maxLength: CONTENT_MAX } }}
    />
    <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
      <Button onClick={onCancel}>취소</Button>
      <Button type="submit" variant="contained">{book ? '저장' : '꽂기'}</Button>
    </Box>
  </Box>

  return <OpenBook left={left} right={right} />
}

export default BookForm
