import { useEffect, useState } from 'react'
import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import ButtonBase from '@mui/material/ButtonBase'
import IconButton from '@mui/material/IconButton'
import CircularProgress from '@mui/material/CircularProgress'
import Alert from '@mui/material/Alert'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogActions from '@mui/material/DialogActions'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import AddIcon from '@mui/icons-material/Add'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import CalendarRecordDialog from './CalendarRecordDialog'
import { getMonthlyCalendar, getDailyCalendar, createCalendar, updateCalendar, deleteCalendar } from '../api'
import { localToday, formatMinutes } from '../utils/formatDate'
import { getReadingStatus } from '../utils/readingStatus'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']
const COMPLETED = getReadingStatus('COMPLETED')

// 그날 가장 많이 읽은 책: 쪽수 합 -> 같으면 시간 합 -> 같으면 먼저 나온 책
// - books: 월별 응답의 그날 책 목록 [{ userBookId, title, coverImageUrl }]
// - records: 그날 기록 목록 [{ userBookId, pagesRead, readingMinutes }]
function pickTopBook(books, records) {
    const totals = new Map()
    for (const record of records) {
        const total = totals.get(record.userBookId) ?? { pages: 0, minutes: 0 }
        total.pages += record.pagesRead ?? 0
        total.minutes += record.readingMinutes ?? 0
        totals.set(record.userBookId, total)
    }
    const score = (book) => totals.get(book.userBookId) ?? { pages: 0, minutes: 0 }
    return books.reduce((top, book) => {
        const a = score(book)
        const b = score(top)
        return a.pages > b.pages || (a.pages === b.pages && a.minutes > b.minutes) ? book : top
    })
}

// 월별 응답의 각 날짜에 topBook(그날 가장 많이 읽은 책)을 붙임
// 월별 응답에는 책별 쪽수가 없어서, 책이 2권 이상인 날만 그날 기록(명세 7.3)을 더 불러와 계산
// 불러오기에 실패하면 첫 책으로
async function withTopBooks(monthly) {
    const days = await Promise.all(monthly.days.map(async (day) => {
        if (day.books.length <= 1) return { ...day, topBook: day.books[0] ?? null }
        try {
            return { ...day, topBook: pickTopBook(day.books, await getDailyCalendar(day.date)) }
        } catch {
            return { ...day, topBook: day.books[0] }
        }
    }))
    return { ...monthly, days }
}

// 'YYYY-MM'을 diff달 만큼 옮김 (예: shiftMonth('2026-12', 1) -> '2027-01')
function shiftMonth(yearMonth, diff) {
    const [year, month] = yearMonth.split('-').map(Number)
    const date = new Date(year, month - 1 + diff, 1)
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function formatDay(date) {
    const [year, month, day] = date.split('-').map(Number)
    const weekday = WEEKDAYS[new Date(year, month - 1, day).getDay()]
    return `${month}월 ${day}일 (${weekday})`
}


function buildCells(yearMonth) {
    const [year, month] = yearMonth.split('-').map(Number)
    const firstWeekday = new Date(year, month - 1, 1).getDay()
    const lastDay = new Date(year, month, 0).getDate() // 다음 달 0일 = 이번 달 마지막 날
    const cells = Array(firstWeekday).fill(null)
    for (let day = 1; day <= lastDay; day++) cells.push(`${yearMonth}-${String(day).padStart(2, '0')}`)
    while (cells.length % 7 !== 0) cells.push(null)
    return cells
}

// 날짜 한 칸: 날짜 숫자 + 표지 비율(2:3) 칸
// - info: 그날 월별 정보 (기록이 없으면 undefined), info.topBook = 그날 가장 많이 읽은 책
// - finished: 그날 완독한 내 서재 책 목록 (기록이 없어도 완독일로 표시, 없으면 [])
// 보여 줄 책: 그날 완독한 책 -> 없으면 가장 많이 읽은 책
function DayCell({ date, info, today, selected, finished, onSelect }) {
    const day = Number(date.slice(8))
    const weekday = new Date(date).getUTCDay() // 'YYYY-MM-DD'는 UTC 자정으로 읽혀서 UTC 요일이 그 날짜의 요일
    const dayColor = weekday === 0 ? 'error.main' : weekday === 6 ? 'primary.light' : 'text.primary'
    const completed = finished.length > 0
    const book = finished[0] ?? info?.topBook
    // 그날 책 수: 기록한 책 + 완독한 책 (같은 책은 한 번만)
    const bookIds = new Set([...(info?.books ?? []), ...finished].map((item) => String(item.userBookId)))
    const moreBooks = Math.max(bookIds.size - 1, 0)
    return <ButtonBase
        onClick={() => onSelect(date)}
        aria-label={`${formatDay(date)}${book ? `, ${book.title}${moreBooks > 0 ? ` 외 ${moreBooks}권` : ''}` : ''}${info ? `, ${info.totalPagesRead}쪽` : ''}${completed ? ', 완독' : ''}`}
        sx={{
            width: '100%', minWidth: 0,
            p: 0.5, borderRadius: 1, flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start',
            border: 2, borderColor: date === today ? 'secondary.main' : 'transparent',
            bgcolor: selected ? 'action.selected' : 'transparent',
            '&:hover': { bgcolor: selected ? 'action.selected' : 'action.hover' },
        }}
    >
        <Typography sx={{ fontSize: 13, fontWeight: 700, color: dayColor, textAlign: 'left', lineHeight: 1.4 }}>{day}</Typography>
        {/* 표지 칸: 보여 줄 책의 표지 -> 표지가 없으면 제목을 적은 색 칸 -> 기록도 완독도 없는 날은 빈 회색 칸 */}
        <Box sx={{ position: 'relative', aspectRatio: '2 / 3', mt: 0.25, borderRadius: 0.5, overflow: 'hidden', bgcolor: book ? 'primary.light' : 'action.hover' }}>
            {book?.coverImageUrl
                ? <Box component="img" src={book.coverImageUrl} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                : book && <Typography sx={{
                    display: { xs: 'none', sm: '-webkit-box' }, WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                    color: '#fff', fontSize: 11, fontWeight: 700, lineHeight: 1.35, px: 0.5, pt: 0.5, textAlign: 'left', wordBreak: 'keep-all',
                }}>{book.title}</Typography>}
            {/* 그날 읽은 책이 더 있으면 오른쪽 위에 +N */}
            {moreBooks > 0 && <Box component="span" sx={{
                display: { xs: 'none', sm: 'block' }, position: 'absolute', top: 4, right: 4, px: 0.5, borderRadius: 999,
                bgcolor: 'rgba(0,0,0,.55)', color: '#fff', fontSize: 10, fontWeight: 700, lineHeight: 1.5,
            }}>+{moreBooks}</Box>}
            {/* 이날 완독한 책이면 아래 가운데 배지 */}
            {completed && <Box component="span" sx={{
                display: { xs: 'none', sm: 'block' }, position: 'absolute', left: '50%', bottom: 6, transform: 'translateX(-50%)',
                px: 0.75, py: 0.25, borderRadius: 999, whiteSpace: 'nowrap',
                bgcolor: COMPLETED.color, color: '#fff', fontSize: 10, fontWeight: 700, lineHeight: 1.4, boxShadow: '0 1px 3px rgba(0,0,0,.3)',
            }}>{COMPLETED.label}</Box>}
        </Box>
    </ButtonBase>
}

// - books: 내 서재 책 목록 (기록을 남길 책 고르기)
// - onOpenBook(userBookId): 기록의 책 제목을 누르면 그 책 상세로
// - onRecordChanged(message): 기록을 남기거나 고치거나 지운 뒤 (App이 알림을 띄우고 서재를 다시 불러옴)
function CalendarPage({ books, onOpenBook, onRecordChanged }) {
    const today = localToday()
    const [yearMonth, setYearMonth] = useState(today.slice(0, 7))
    const [selectedDate, setSelectedDate] = useState(today)
    const [monthly, setMonthly] = useState(null)
    const [monthlyError, setMonthlyError] = useState('')
    const [daily, setDaily] = useState([])
    const [dailyLoading, setDailyLoading] = useState(true)
    const [dailyError, setDailyError] = useState('')
    const [editor, setEditor] = useState(null) // 열려 있는 기록 Dialog: { record } (record가 null이면 새로 추가)
    const [deleteTarget, setDeleteTarget] = useState(null) // 지울지 묻고 있는 기록
    const [reloadKey, setReloadKey] = useState(0) // 기록을 바꾼 뒤 1씩 올려서 달력과 목록을 다시 불러옴

    // 달이 바뀌면 월별 캘린더 불러오기
    useEffect(() => {
        let active = true // 달을 또 바꾼 뒤 늦게 온 응답은 무시
        async function load() {
            setMonthly(null)
            setMonthlyError('')
            try {
                const data = await withTopBooks(await getMonthlyCalendar(yearMonth))
                if (active) setMonthly(data)
            } catch {
                if (active) setMonthlyError('캘린더를 불러오지 못했습니다. 서버 연결을 확인해 주세요.')
            }
        }
        load()
        return () => { active = false }
    }, [yearMonth, reloadKey])

    // 고른 날이 바뀌면 그날 기록 불러오기
    useEffect(() => {
        let active = true
        async function load() {
            setDailyLoading(true)
            setDailyError('')
            try {
                const data = await getDailyCalendar(selectedDate)
                if (active) setDaily(data)
            } catch {
                if (active) setDailyError('기록을 불러오지 못했습니다.')
            } finally {
                if (active) setDailyLoading(false)
            }
        }
        load()
        return () => { active = false }
    }, [selectedDate, reloadKey])

    // 달 이동: 이번 달로 돌아오면 오늘을, 다른 달이면 그달 1일을 고름
    function moveMonth(next) {
        setYearMonth(next)
        setSelectedDate(next === today.slice(0, 7) ? today : `${next}-01`)
    }


    // 기록 저장: 새로 추가 (명세 7.1) 또는 고치기 (명세 7.6)
    // 실패하면 에러를 그대로 던져서 Dialog가 문구를 보여 줌
    async function handleSubmitRecord(values) {
        const { userBookId, readingDate, pagesRead, readingMinutes, memo } = values
        if (editor.record) {
            await updateCalendar(editor.record.calendarId, { readingDate, pagesRead, readingMinutes, memo })
        } else {
            await createCalendar(userBookId, { readingDate, pagesRead, readingMinutes, memo: memo || null })
        }
        const message = editor.record ? '기록을 고쳤습니다.' : '기록을 남겼습니다.'
        setEditor(null)
        // 저장한 날짜로 이동해서 바로 보이게
        setYearMonth(readingDate.slice(0, 7))
        setSelectedDate(readingDate)
        setReloadKey((key) => key + 1)
        onRecordChanged(message)
    }

    // 기록 삭제 (명세 7.7)
    async function handleDelete() {
        const target = deleteTarget
        setDeleteTarget(null)
        try {
            await deleteCalendar(target.calendarId)
            setReloadKey((key) => key + 1)
            onRecordChanged('기록을 삭제했습니다.')
        } catch (error) {
            onRecordChanged(error.message || '삭제에 실패했습니다. 서버 연결을 확인해 주세요.')
        }
    }

    const [year, month] = yearMonth.split('-').map(Number)
    const dayInfo = new Map((monthly?.days ?? []).map((day) => [day.date, day]))
    const summary = monthly?.summary
    // 완독일별 책 (독서 기록이 없어도 완독한 날 캘린더에 보여 줌)
    // 월별 응답의 periods(명세 7.3: 이 달과 겹치는 읽은 기간 { userBookId, title, coverImageUrl, startedAt, completedAt })에서
    // completedAt이 있는 책 = 완독한 책 (읽는 중이면 completedAt이 null)
    const finishedOn = new Map()
    for (const period of monthly?.periods ?? []) {
        if (!period.completedAt) continue
        if (!finishedOn.has(period.completedAt)) finishedOn.set(period.completedAt, [])
        finishedOn.get(period.completedAt).push(period)
    }
    const finishedOf = (date) => finishedOn.get(date) ?? []
    const finishedToday = finishedOf(selectedDate)

    return <Box sx={{ maxWidth: 900, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
        <Paper sx={{ p: { xs: 1.5, sm: 3 } }}>
            {/* 월 이동 + 이번 달 요약 */}
            <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                <IconButton onClick={() => moveMonth(shiftMonth(yearMonth, -1))} aria-label="이전 달"><ChevronLeftIcon /></IconButton>
                <Typography variant="h5" component="h1" sx={{ minWidth: 140, textAlign: 'center' }}>{year}년 {month}월</Typography>
                <IconButton onClick={() => moveMonth(shiftMonth(yearMonth, 1))} aria-label="다음 달"><ChevronRightIcon /></IconButton>
                {yearMonth !== today.slice(0, 7) && <Button size="small" onClick={() => moveMonth(today.slice(0, 7))}>이번 달</Button>}
                <Box sx={{ flexGrow: 1 }} />
                {summary && <Typography variant="body2" color="text.secondary">
                    읽은 날 <b>{summary.readingDays}</b>일 · <b>{summary.totalPagesRead}</b>쪽 · {formatMinutes(summary.totalReadingMinutes)}
                </Typography>}
            </Box>

            {monthlyError && <Alert severity="error" sx={{ mb: 2 }}>{monthlyError}</Alert>}

            {/* 요일 + 달력 (불러오는 동안은 흐리게) */}
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 0.5, opacity: monthly ? 1 : 0.5, transition: 'opacity .2s' }}>
                {WEEKDAYS.map((weekday, index) => <Typography
                    key={weekday} variant="caption"
                    sx={{ textAlign: 'center', fontWeight: 700, color: index === 0 ? 'error.main' : index === 6 ? 'primary.light' : 'text.secondary' }}
                >{weekday}</Typography>)}
                {buildCells(yearMonth).map((date, index) => date
                    ? <DayCell
                        key={date} date={date} info={dayInfo.get(date)} today={today} selected={date === selectedDate}
                        finished={finishedOf(date)} onSelect={setSelectedDate}
                    />
                    : <Box key={`empty-${index}`} />)}
            </Box>
        </Paper>

        {/* 고른 날의 기록 */}
        <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                <Typography variant="h6" component="h2" sx={{ flexGrow: 1 }}>{formatDay(selectedDate)}</Typography>
                <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={() => setEditor({ record: null })}>기록 추가</Button>
            </Box>
            {/* 이날 완독한 책 (완독일 기준, 누르면 그 책 상세로) */}
            {finishedToday.length > 0 && <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 1.5 }}>
                {finishedToday.map((book) => <Paper key={book.userBookId} variant="outlined" sx={{ p: 1.5, display: 'flex', alignItems: 'center', gap: 1.5, borderColor: COMPLETED.color }}>
                    <Box component="span" sx={{ px: 0.75, py: 0.25, borderRadius: 999, bgcolor: COMPLETED.color, color: '#fff', fontSize: 12, fontWeight: 700, lineHeight: 1.4 }}>{COMPLETED.label}</Box>
                    <ButtonBase onClick={() => onOpenBook(book.userBookId)} sx={{ fontWeight: 700, fontSize: 16, '&:hover': { textDecoration: 'underline' } }}>
                        {book.title}
                    </ButtonBase>
                    <Typography variant="body2" color="text.secondary">이날 다 읽었어요</Typography>
                </Paper>)}
            </Box>}
            {dailyLoading
                ? <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}><CircularProgress size={28} /></Box>
                : dailyError
                    ? <Alert severity="error">{dailyError}</Alert>
                    : daily.length === 0
                        ? <Typography color="text.secondary" sx={{ py: 2 }}>{finishedToday.length > 0 ? '이날 남긴 독서 기록은 없어요.' : '이날은 기록이 없어요.'}</Typography>
                        : <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                            {daily.map((record) => <Paper key={record.calendarId} variant="outlined" sx={{ p: 2 }}>
                                <Box sx={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 1.5 }}>
                                    <ButtonBase onClick={() => onOpenBook(record.userBookId)} sx={{ fontWeight: 700, fontSize: 16, '&:hover': { textDecoration: 'underline' } }}>
                                        {record.title}
                                    </ButtonBase>
                                    <Typography variant="body2" color="text.secondary" sx={{ flexGrow: 1 }}>
                                        {record.pagesRead}쪽{record.readingMinutes ? ` · ${formatMinutes(record.readingMinutes)}` : ''}
                                    </Typography>
                                    <Box sx={{ alignSelf: 'center' }}>
                                        <IconButton size="small" aria-label="기록 고치기" onClick={() => setEditor({ record })}><EditIcon fontSize="small" /></IconButton>
                                        <IconButton size="small" aria-label="기록 삭제" onClick={() => setDeleteTarget(record)}><DeleteIcon fontSize="small" /></IconButton>
                                    </Box>
                                </Box>
                                {record.memo && <Typography sx={{ mt: 1, whiteSpace: 'pre-wrap', color: 'text.secondary' }}>{record.memo}</Typography>}
                            </Paper>)}
                        </Box>}
        </Box>

        {/* 기록 추가, 고치기 (열 때마다 새로 만들어서 입력칸이 처음 값으로 시작) */}
        {editor && <CalendarRecordDialog
            record={editor.record}
            defaultDate={selectedDate}
            books={books}
            onSubmit={handleSubmitRecord}
            onClose={() => setEditor(null)}
        />}

        {/* 삭제 확인 */}
        <Dialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)}>
            <DialogTitle>기록을 삭제할까요?</DialogTitle>
            <DialogContent>
                <DialogContentText>
                    {deleteTarget && `「${deleteTarget.title}」 ${formatDay(deleteTarget.readingDate)} 기록을 삭제합니다. 되돌릴 수 없어요.`}
                </DialogContentText>
            </DialogContent>
            <DialogActions>
                <Button onClick={() => setDeleteTarget(null)}>취소</Button>
                <Button color="error" variant="contained" onClick={handleDelete}>삭제</Button>
            </DialogActions>
        </Dialog>
    </Box>
}

export default CalendarPage