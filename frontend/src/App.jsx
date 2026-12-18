import { useEffect, useState } from 'react'
import Container from '@mui/material/Container'
import Snackbar from '@mui/material/Snackbar'
import Header from './components/Header'
import BookList from './components/BookList'
import PublicShelf from './components/PublicShelf'
import PublicBookDetail from './components/PublicBookDetail'
import MemberShelf from './components/MemberShelf'
import BookPicker from './components/BookPicker'
import BookForm from './components/BookForm'
import BookDetail from './components/BookDetail'
import CalendarPage from './components/CalendarPage'
import LoginForm from './components/LoginForm'
import SignUp from './components/SignUp'
import { matchesStatus, getReadingStatus } from './utils/readingStatus'
import { normalizeIsbn } from './utils/isbn'
import { getBooks, getBook, updateBook, deleteBook, getCatalogBook, addToShelf, login, signUp, logout, restoreLogin, setOnAuthExpired, generateCover } from './api'

function App() {
  const [books, setBooks] = useState([])
  const [page, setPage] = useState('list')
  const [selectedId, setSelectedId] = useState(null)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('전체')
  const [sort, setSort] = useState('newest')
  const [status, setStatus] = useState('전체') // 독서 상태 필터
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [generatingId, setGeneratingId] = useState(null)
  const [statusSaving, setStatusSaving] = useState(false) // 상세 화면에서 독서 상태를 저장하는 중
  const [pickedBook, setPickedBook] = useState(null) // 전체 도서에서 꽂으려고 고른 책
  const [formBack, setFormBack] = useState('myshelf') // 새로 꽂는 폼에서 취소하면 돌아갈 화면
  const [pickBack, setPickBack] = useState('myshelf') // 책 찾기 화면에서 취소하면 돌아갈 화면 (내 서재 또는 메인)
  const [user, setUser] = useState(null) // 로그인한 회원 { memberId, email } (없으면 null)
  const [authChecking, setAuthChecking] = useState(true) // 앱 시작 시 로그인 되살리는 중
  const [publicItem, setPublicItem] = useState(null) // 공개 서재에서 고른 다른 회원의 항목
  const [publicBack, setPublicBack] = useState('list') // 읽기 전용 상세에서 돌아갈 화면 (공개 서재 또는 회원 서재)
  const [memberId, setMemberId] = useState(null) // 보고 있는 다른 회원의 번호 (회원 서재 화면)
  const selected = books.find((book) => String(book.userBookId) === String(selectedId))
  const myBookIds = new Set(books.map((book) => String(book.userBookId))) // 공개 서재에서 내 책 구분용
  // 검색어로 거르기 -> 독서 상태로 거르기 -> 카테고리로 거르기
  const searched = books.filter((book) => (book.title + book.author + book.content).toLowerCase().includes(search.toLowerCase()))
  const byStatus = searched.filter((book) => matchesStatus(book, status))
  const filtered = byStatus.filter((book) => category === '전체' || book.category === category)
  // 정렬 (원본을 바꾸지 않도록 복사본을 정렬)
  const sorted = [...filtered].sort((a, b) => {
    if (sort === 'oldest') return a.createdAt.localeCompare(b.createdAt)
    if (sort === 'rating') return b.rating - a.rating
    if (sort === 'title') return a.title.localeCompare(b.title, 'ko')
    return b.createdAt.localeCompare(a.createdAt) // 최신순
  })

  // 앱 시작 시 한 번: 저장된 refreshToken으로 로그인 되살리기
  useEffect(() => {
    let active = true
    restoreLogin().then((me) => {
      if (!active) return
      setUser(me)
      setAuthChecking(false)
    })
    return () => { active = false }
  }, [])

  // 재발급까지 실패해 로그인이 풀리면 (api.js가 알려 줌) 로그인 화면으로
  useEffect(() => {
    setOnAuthExpired(() => {
      setUser(null)
      setBooks([])
      setSelectedId(null)
      setPage('login')
      setNotice('로그인이 만료되었습니다. 다시 로그인해 주세요.')
    })
    return () => setOnAuthExpired(null)
  }, [])

  // 도서 목록 불러오기 (GET /books) — 로그인한 회원이 바뀔 때마다 (로그인 전에는 부르지 않음)
  useEffect(() => {
    if (!user) return
    let active = true // 화면이 사라진 뒤 늦게 온 응답은 무시
    async function loadBooks() {
      setLoading(true)
      setError('')
      try {
        const data = await getBooks()
        if (active) setBooks(data)
      } catch {
        if (active) setError('서버에 연결할 수 없습니다. 백엔드 서버가 켜져 있는지 확인해 주세요.')
      } finally {
        if (active) setLoading(false)
      }
    }
    loadBooks()
    return () => { active = false }
  }, [user])




  // 도서 1권 불러오기 (GET /books/:userBookId) — 선택한 도서가 바뀔 때마다 최신 정보로 교체
  useEffect(() => {
    if (selectedId === null) return
    let active = true
    async function loadBookDetail(bookId) {
      try {
        // 1. 서버에서 내 서재 책 정보 가져오기 (GET)
        const book = await getBook(bookId)
        // 2. 가져온 도서 정보를 화면 상태에 저장
        if (active) setBooks((current) => current.map((item) => String(item.userBookId) === String(book.userBookId) ? book : item))
      } catch {
        if (active) setNotice('도서 정보를 불러오지 못했습니다.')
      }
    }
    loadBookDetail(selectedId)
    return () => { active = false }
  }, [selectedId])

  // 화면 전환
  function go(next) { setPage(next); setNotice(''); window.scrollTo(0, 0) }
  // 새 책 꽂기: 먼저 책 찾기 화면으로. from: 책 찾기에서 취소하면 돌아갈 화면
  function handleCreate(from) { setSelectedId(null); setPickedBook(null); setPickBack(from); go('pick') }
  // 찾는 책이 없어서 직접 입력
  function handleManualEntry() { setPickedBook(null); setFormBack('pick'); go('form') }
  function handleSelect(userBookId) { setSelectedId(userBookId); go('detail') }

  // 전체 도서(메인) 또는 책 찾기 화면에서 책을 고름: 내 서재에 있으면 그 책 상세로, 없으면 꽂기 폼으로
  // from: 꽂기 폼에서 취소하면 돌아갈 화면
  async function handleCatalogSelect(bookId, from = 'list') {
    try {
      const book = await getCatalogBook(bookId)
      if (book.userBookId !== null) {
        handleSelect(book.userBookId)
      } else {
        setSelectedId(null)
        setPickedBook(book)
        setFormBack(from)
        go('form')
      }
    } catch { setNotice('도서 정보를 불러오지 못했습니다.') }
  }

  // 공개 서재(메인)나 회원 서재에서 리뷰를 고름: 내 서재의 책이면 내 상세로, 다른 회원 것이면 읽기 전용 상세로
  // from: 읽기 전용 상세에서 돌아갈 화면
  function handlePublicSelect(item, from = 'list') {
    if (myBookIds.has(String(item.userBookId))) {
      handleSelect(item.userBookId)
    } else {
      setPublicItem(item)
      setPublicBack(from)
      go('public')
    }
  }

  // 작성자 이름을 누름: 나면 내 책장으로, 다른 회원이면 그 회원의 서재로
  function handleOpenMember(id) {
    if (String(id) === String(user?.memberId)) {
      go('myshelf')
    } else {
      setMemberId(id)
      go('member')
    }
  }

  // 로그아웃: 회원 정보 지우고 서가로
  function handleLogout() {
    logout()
    setUser(null)
    setBooks([]) // 다음 사람이 이전 회원의 서재를 보지 않게
    setSelectedId(null)
    go('list')
    setNotice('로그아웃되었습니다.')
  }

  // 내 책장(내 서재)으로
  function handleMyShelf() { go('myshelf') }


  // 캘린더에서 기록을 바꾼 뒤: 알림 + 서재 다시 불러오기 (읽고 싶은 책에 기록을 남기면 읽는 중으로 바뀌므로)
  async function handleRecordChanged(message) {
    setNotice(message)
    try {
      setBooks(await getBooks())
    } catch {
      // 서재 목록은 다음에 다시 불러올 때 맞춰짐
    }
  }

  // 등록(POST) / 수정(PATCH)
  // 입력 검사는 BookForm에서 끝난 상태
  async function handleSave(form) {
    const values = { title: form.title.trim(), author: form.author.trim(), content: form.content.trim(), rating: Number(form.rating), category: form.category }
    // 읽은 날짜 (명세 6.1, 6.4): 상태에 맞는 칸만, 입력했을 때만 보냄 (비우면 서버가 날짜 규칙대로 채움)
    const dates = {}
    if (form.readingStatus !== 'WANT_TO_READ' && form.startedAt) dates.startedAt = form.startedAt
    if (form.readingStatus === 'COMPLETED' && form.completedAt) dates.completedAt = form.completedAt
    try {
      let saved
      if (pickedBook) {
        // 전체 도서에서 고른 책 꽂기 (명세 POST /user-books): 책은 bookId로, 나머지는 입력값
        saved = await addToShelf({ bookId: pickedBook.bookId, readingStatus: form.readingStatus, rating: values.rating, content: values.content, ...dates })
        setBooks((current) => [saved, ...current])
      } else if (selected) {
        // 수정 (명세 6.4 PATCH): 독서 상태, 별점, 리뷰, 읽은 날짜 중 바뀐 것만 보냄
        // 제목, 저자, 카테고리는 공통 도서 정보라 보내지 않음 (보내면 400). 수정 시각은 서버가 채움
        const edited = {
          readingStatus: form.readingStatus,
          rating: values.rating,
          content: values.content,
          ...dates,
        }
        const changes = {}
        for (const key in edited) {
          if (edited[key] !== (selected[key] ?? null)) changes[key] = edited[key]
        }
        saved = await updateBook(selected.userBookId, changes)
        setBooks((current) => current.map((book) => String(book.userBookId) === String(saved.userBookId) ? saved : book))
      } else {
        // 찾는 책이 없어서 직접 입력한 책 꽂기 (명세 newBook)
        // ISBN은 입력했을 때만 ISBN-13으로 정리해서 보냄 (입력 검사는 BookForm에서 끝남)
        const newBook = { title: values.title, author: values.author, category: values.category }
        if (form.isbn.trim()) newBook.isbn = normalizeIsbn(form.isbn)
        saved = await addToShelf({ newBook, readingStatus: form.readingStatus, rating: values.rating, content: values.content, ...dates })
        setBooks((current) => [saved, ...current])
      }
      setSelectedId(null)
      setPickedBook(null)
      go('myshelf')
      setNotice(selected ? '도서를 수정했습니다.' : '도서를 등록했습니다.')
    } catch (error) {
      // 서버가 답한 실패(ApiError, status 있음)는 그 문구를, 서버에 닿지 못했으면 연결 안내를 보여 줌
      setNotice(error.status ? error.message : '저장에 실패했습니다. 서버 연결을 확인해 주세요.')
    }
  }

  // 삭제(DELETE) — 삭제 확인은 BookDetail의 Dialog에서
  async function handleDelete() {
    if (!selected) return
    try {
      await deleteBook(selected.userBookId)
      setBooks((current) => current.filter((book) => String(book.userBookId) !== String(selected.userBookId)))
      setSelectedId(null)
      go('myshelf')
      setNotice('도서를 삭제했습니다.')
    } catch { setNotice('삭제에 실패했습니다. 서버 연결을 확인해 주세요.') }
  }

  // 로그인 (확인 방법은 api.js의 login이 담당)
  async function handleLogin({ email, password }) {
    try {
      setUser(await login({ email, password }))
      go('list')
      setNotice('로그인되었습니다.')
    } catch (error) {
      setNotice(error.status === 401 ? error.message : '로그인에 실패했습니다. 서버 연결을 확인해 주세요.')
    }
  }

  // 회원가입 (이미 가입된 이메일이면 409)
  async function handleSignUp({ email, password }) {
    try {
      await signUp({ email, password })
      go('login')
      setNotice('회원가입이 완료되었습니다. 로그인해 주세요.')
    } catch (error) {
      setNotice(error.status === 409 ? error.message : '회원가입에 실패했습니다. 서버 연결을 확인해 주세요.')
    }
  }

  // AI 표지 생성 (1, 2단계는 Vite 서버의 server/generateCover.js가 처리 — API 키를 브라우저에 노출하지 않기 위해)
  async function handleGenerateCover(quality) {
    if (!selected || generatingId !== null) return
    const { userBookId, title, author, content } = selected
    setGeneratingId(userBookId)
    setNotice('')

    try {
      // 1. 도서 제목과 내용으로 프롬프트 구성 -> 서버에 도서 정보 전달
      // 2. OpenAI로 표지 이미지 생성 요청 (POST) -> 서버가 b64_json만 돌려줌
      const b64 = await generateCover({ title, author, content, quality })

      // 3. 응답의 b64_json을 Data URL로 변환
      const coverImageUrl = `data:image/png;base64,${b64}`

      // 4. 변환한 Data URL을 서버에 저장 (PATCH /user-books/{id}, coverImageUrl만)
      // 백엔드가 Supabase Storage에 올리고 수정된 서재 항목을 돌려줌 (coverImageUrl = 공개 HTTPS 주소)
      // 서버가 에러를 주면 그 문구, 연결이 안 되면 기본 문구
      const saved = await updateBook(userBookId, { coverImageUrl }).catch((error) => {
        throw new Error(error.status ? error.message : '표지 저장에 실패했습니다. 잠시 후 다시 시도해 주세요.')
      })

      // 5. 서버가 돌려준 URL로 화면 상태 업데이트 (Base64 대신)
      setBooks((current) => current.map((book) =>
        book.userBookId === userBookId
          ? { ...book, coverImageUrl: saved.coverImageUrl, coverImageStatus: saved.coverImageStatus }
          : book))
      setNotice('AI 표지를 저장했습니다.')
    } catch (error) {
      setNotice(error instanceof TypeError ? '표지 생성 서버에 연결할 수 없습니다.' : error.message)
    } finally {
      setGeneratingId(null)
    }
  }

  // 상세 화면에서 독서 상태만 바로 바꾸기 (명세 6.4 PATCH, readingStatus만)
  // 날짜는 서버가 규칙대로 맞춤. 저장하는 동안 statusSaving으로 상세 화면의 다른 버튼을 잠금
  async function handleStatusChange(readingStatus) {
    if (!selected || statusSaving || generatingId !== null || readingStatus === selected.readingStatus) return
    setStatusSaving(true)
    setNotice('')
    try {
      const saved = await updateBook(selected.userBookId, { readingStatus })
      // 수정 응답에는 독서 기록 합계(stats)가 없어서 기존 값에 덮어씀
      setBooks((current) => current.map((book) =>
        String(book.userBookId) === String(saved.userBookId) ? { ...book, ...saved } : book))
      setNotice(`독서 상태를 '${getReadingStatus(readingStatus)?.label}'(으)로 바꿨습니다.`)
    } catch (error) {
      setNotice(error.status ? error.message : '상태 변경에 실패했습니다. 서버 연결을 확인해 주세요.')
    } finally {
      setStatusSaving(false)
    }
  }
  // 실제로 보여 줄 화면: 로그인 확인 중이면 대기, 로그인 안 했으면 로그인, 회원가입만 허용
  const needLogin = !user && page !== 'login' && page !== 'signup'
  const shownPage = authChecking ? 'checking' : needLogin ? 'login' : page

  return <>
    <Header page={shownPage} user={user} onNavigate={go} onCalendar={() => go('calendar')} onMyShelf={handleMyShelf} onLogout={handleLogout} />
    <Container component="main" maxWidth="lg" sx={{ py: 4 }}>
      {/* 메인: 공개 서재 (모든 회원의 읽는 중, 완독 책과 리뷰) */}
      {shownPage === 'list' && <PublicShelf isMine={(item) => myBookIds.has(String(item.userBookId))} onSelect={handlePublicSelect} onOpenMember={handleOpenMember} onCreate={() => handleCreate('list')} />}
      {shownPage === 'public' && publicItem && <PublicBookDetail item={publicItem} onAddToShelf={() => handleCatalogSelect(publicItem.bookId, 'public')} onOpenMember={handleOpenMember} onBack={() => go(publicBack)} />}
      {/* 다른 회원의 서재 (읽기 전용) */}
      {shownPage === 'member' && memberId !== null && <MemberShelf memberId={memberId} onSelect={(item) => handlePublicSelect(item, 'member')} onBack={() => go('list')} />}
      {/* 내 서재 */}
      {shownPage === 'myshelf' && <BookList books={sorted} searchedBooks={searched} statusBooks={byStatus} status={status} onStatus={setStatus} loading={loading} error={error} search={search} onSearch={setSearch} category={category} onCategory={setCategory} sort={sort} onSort={setSort} onSelect={handleSelect} onCreate={() => handleCreate('myshelf')} />}
      {shownPage === 'form' && <BookForm book={selected} catalogBook={pickedBook} onSubmit={handleSave} onCancel={() => go(selected ? 'detail' : formBack)} />}
      {shownPage === 'calendar' && <CalendarPage books={books} onOpenBook={handleSelect} onRecordChanged={handleRecordChanged} />}
      {shownPage === 'pick' && <BookPicker onPick={(bookId) => handleCatalogSelect(bookId, 'pick')} onManual={handleManualEntry} onCancel={() => go(pickBack)} />}
      {shownPage === 'detail' && selected && <BookDetail book={selected} onEdit={() => go('form')} onDelete={handleDelete} onGenerateCover={handleGenerateCover} coverBusy={generatingId !== null} generating={generatingId === selected.userBookId} onStatusChange={handleStatusChange} statusSaving={statusSaving} />}
      {shownPage === 'login' && <LoginForm onLogin={handleLogin} onNavigate={go} />}
      {shownPage === 'signup' && <SignUp onSignUp={handleSignUp} onNavigate={go} />}
    </Container>
    {/* 알림 메시지 (아래쪽에 잠깐 떴다 사라짐) */}
    <Snackbar
      open={!!notice} message={notice} autoHideDuration={4000}
      onClose={(event, reason) => { if (reason !== 'clickaway') setNotice('') }}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    />
  </>
}

export default App
