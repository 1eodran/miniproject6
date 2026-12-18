import { useState } from 'react'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import Alert from '@mui/material/Alert'
import CircularProgress from '@mui/material/CircularProgress'
import { getReadingStatus } from '../utils/readingStatus'
import { localToday } from '../utils/formatDate'

const MINUTES_MAX = 1440 // 하루 = 1440분
const MEMO_MAX = 1000
// 책 고르기 목록 순서: 읽는 중 -> 읽고 싶은 책 -> 완독 -> 상태 없음, 같은 상태끼리는 제목 가나다순
const STATUS_ORDER = { READING: 0, WANT_TO_READ: 1, COMPLETED: 2 }

// 독서 기록 추가, 수정 Dialog (명세 7.1, 7.6)
// - record: 고칠 기록 (없으면 새로 추가)
// - defaultDate: 새로 추가할 때 처음 채울 날짜 (미래면 오늘로)
// - books: 내 서재 책 목록. 새로 추가할 때만 고름 (수정할 때는 책을 바꿀 수 없음)
// - onSubmit(values): 저장. 실패하면 에러를 던지고, Dialog가 그 문구를 보여 줌

function CalendarRecordDialog({ record, defaultDate, books, onSubmit, onClose }) {
    const today = localToday()
    const editing = Boolean(record)
    const sortedBooks = [...books].sort((a, b) =>
        (STATUS_ORDER[a.readingStatus] ?? 3) - (STATUS_ORDER[b.readingStatus] ?? 3) || a.title.localeCompare(b.title, 'ko'))
    const [form, setForm] = useState({
        userBookId: record?.userBookId ?? sortedBooks[0]?.userBookId ?? '',
        readingDate: record?.readingDate ?? (defaultDate > today ? today : defaultDate),
        pagesRead: record?.pagesRead ?? '',
        readingMinutes: record?.readingMinutes ?? '',
        memo: record?.memo ?? '',
    })
    const [errors, setErrors] = useState({})
    const [saving, setSaving] = useState(false)
    const [submitError, setSubmitError] = useState('')

    // 백엔드와 같은 입력 규칙 (명세 7.1)
    function validate(values) {
        const newErrors = {}
        const isWhole = (value) => /^\d+$/.test(String(value)) // 0 이상의 정수
        if (!editing && !values.userBookId) newErrors.userBookId = '기록할 책을 고르세요.'
        if (!values.readingDate) newErrors.readingDate = '읽은 날짜를 고르세요.'
        else if (values.readingDate > today) newErrors.readingDate = '미래 날짜는 기록할 수 없어요.'
        if (!isWhole(values.pagesRead) || Number(values.pagesRead) < 1) newErrors.pagesRead = '읽은 쪽수를 1 이상으로 입력하세요.'
        if (values.readingMinutes !== '' && (!isWhole(values.readingMinutes) || Number(values.readingMinutes) > MINUTES_MAX)) {
            newErrors.readingMinutes = `독서 시간은 0~${MINUTES_MAX}분으로 입력하세요.`
        }
        if (values.memo.length > MEMO_MAX) newErrors.memo = `메모는 ${MEMO_MAX}자까지 쓸 수 있어요.`
        return newErrors
    }
    // 입력값 변경 + 해당 필드 에러 해제
    function handleChange(name, value) {
        setForm({ ...form, [name]: value })
        if (errors[name]) setErrors({ ...errors, [name]: '' })
    }

    async function handleSubmit(event) {
        event.preventDefault()
        const newErrors = validate(form)
        setErrors(newErrors)
        const errorFields = Object.keys(newErrors)
        if (errorFields.length > 0) {
            document.getElementById(`record-${errorFields[0]}`)?.focus() // 첫 번째 에러 칸으로 이동
            return
        }
        setSaving(true)
        setSubmitError('')
        try {
            await onSubmit({
                userBookId: form.userBookId,
                readingDate: form.readingDate,
                pagesRead: Number(form.pagesRead),
                readingMinutes: form.readingMinutes === '' ? 0 : Number(form.readingMinutes),
                memo: form.memo.trim(),
            })
        } catch (error) {
            setSubmitError(error.message || '저장에 실패했습니다. 서버 연결을 확인해 주세요.')
            setSaving(false)
        }
    }

    const statusLabel = (book) => getReadingStatus(book.readingStatus)?.label ?? '상태 없음'

    return <Dialog open onClose={saving ? undefined : onClose} fullWidth maxWidth="xs">
        <Box component="form" noValidate onSubmit={handleSubmit}>
            <DialogTitle>{editing ? '독서 기록 고치기' : '독서 기록 남기기'}</DialogTitle>
            <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: '8px !important' }}>
                {submitError && <Alert severity="error">{submitError}</Alert>}
                {editing
                    ? <TextField label="책" value={record.title} disabled />
                    : <TextField
                        id="record-userBookId" select label="책" required value={form.userBookId}
                        onChange={(event) => handleChange('userBookId', event.target.value)}
                        error={!!errors.userBookId}
                        helperText={errors.userBookId || (sortedBooks.length === 0 ? '내 서재에 책이 없어요. 먼저 책을 꽂아 주세요.' : '읽고 싶은 책에 기록하면 읽는 중으로 바뀌어요.')}
                    >
                        {sortedBooks.map((book) => <MenuItem key={book.userBookId} value={book.userBookId}>
                            {book.title} ({statusLabel(book)})
                        </MenuItem>)}
                    </TextField>}
                <TextField
                    id="record-readingDate" label="읽은 날짜" type="date" required value={form.readingDate}
                    onChange={(event) => handleChange('readingDate', event.target.value)}
                    error={!!errors.readingDate} helperText={errors.readingDate}
                    slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: today } }}
                />
                <Box sx={{ display: 'flex', gap: 2 }}>
                    <TextField
                        id="record-pagesRead" label="읽은 쪽수" type="number" required value={form.pagesRead}
                        onChange={(event) => handleChange('pagesRead', event.target.value)}
                        error={!!errors.pagesRead} helperText={errors.pagesRead}
                        slotProps={{ htmlInput: { min: 1, step: 1 } }}
                        sx={{ flex: 1 }}
                    />
                    <TextField
                        id="record-readingMinutes" label="독서 시간(분)" type="number" value={form.readingMinutes}
                        onChange={(event) => handleChange('readingMinutes', event.target.value)}
                        error={!!errors.readingMinutes} helperText={errors.readingMinutes || '비우면 0분'}
                        slotProps={{ htmlInput: { min: 0, max: MINUTES_MAX, step: 1 } }}
                        sx={{ flex: 1 }}
                    />
                </Box>
                <TextField
                    id="record-memo" label="메모" multiline minRows={3} value={form.memo}
                    onChange={(event) => handleChange('memo', event.target.value)}
                    error={!!errors.memo} helperText={errors.memo || `${form.memo.length} / ${MEMO_MAX}`}
                    slotProps={{ htmlInput: { maxLength: MEMO_MAX } }}
                />
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2 }}>
                <Button onClick={onClose} disabled={saving}>취소</Button>
                <Button
                    type="submit" variant="contained" disabled={saving || (!editing && sortedBooks.length === 0)}
                    startIcon={saving ? <CircularProgress size={16} color="inherit" /> : null}
                >
                    {editing ? '저장' : '기록하기'}
                </Button>
            </DialogActions>
        </Box>
    </Dialog>

}

export default CalendarRecordDialog
