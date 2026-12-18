import { useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import OpenBook from './OpenBook'
import Logo from './Logo'

// 이메일: 영문, 숫자와 일반 기호(. _ % + -)만. 한글 등 다른 글자는 받지 않음
// 아이디@도메인.최상위도메인 (예: name.kim@example.co.kr)
const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/
const NON_ASCII = /[^\x21-\x7E]/ // 영문, 숫자, 기호가 아닌 글자 (한글, 공백 등)
const EMAIL_MAX = 100
const PASSWORD_MIN = 8
const PASSWORD_MAX = 20
const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d)/ // 영문, 숫자 각 1자 이상

// 회원가입 화면: 펼친 책 (왼쪽: 서재 소개 / 오른쪽: 입력칸)
// 이메일, 비밀번호만 받음 (익명 기준). 비밀번호 확인은 화면에서만 쓰고 보내지 않음
function SignUp({ onSignUp, onNavigate }) {
    const [form, setForm] = useState({ email: '', password: '', passwordConfirm: '' })
    const [errors, setErrors] = useState({})

    function validate(values) {
        const newErrors = {}
        if (!values.email.trim()) newErrors.email = '이메일을 입력하세요.'
        else if (NON_ASCII.test(values.email.trim())) newErrors.email = '이메일은 영문, 숫자로 입력하세요. 한글은 쓸 수 없어요.'
        else if (!EMAIL_PATTERN.test(values.email.trim())) newErrors.email = '이메일 형식이 올바르지 않습니다. (예: name@example.com)'
        else if (values.email.trim().length > EMAIL_MAX) newErrors.email = `이메일은 ${EMAIL_MAX}자 이하로 입력하세요.`
        if (!values.password) newErrors.password = '비밀번호를 입력하세요.'
        else if (values.password.length < PASSWORD_MIN || values.password.length > PASSWORD_MAX) newErrors.password = `비밀번호는 ${PASSWORD_MIN}~${PASSWORD_MAX}자로 입력하세요.`
        else if (!PASSWORD_PATTERN.test(values.password)) newErrors.password = '비밀번호에 영문과 숫자를 각각 1자 이상 넣으세요.'
        if (!values.passwordConfirm) newErrors.passwordConfirm = '비밀번호를 한 번 더 입력하세요.'
        else if (values.passwordConfirm !== values.password) newErrors.passwordConfirm = '비밀번호가 일치하지 않습니다.'
        return newErrors
    }

    // 입력값 변경 + 해당 필드 에러 해제
    function handleChange(name, value) {
        setForm({ ...form, [name]: value })
        if (errors[name]) setErrors({ ...errors, [name]: '' })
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
        onSignUp({ email: form.email.trim(), password: form.password })
    }

    const left = <Box sx={{ my: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5, textAlign: 'center' }}>
        <Logo size={160} />
        <Typography color="text.secondary" sx={{ wordBreak: 'keep-all' }}>
            이메일 하나로 나만의 서재를 시작하세요.<br />이름이나 닉네임은 받지 않아요.
        </Typography>
    </Box>

    const right = <Box component="form" noValidate onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, maxWidth: 400, mx: 'auto' }}>
        <Typography variant="h5" component="h1">회원가입</Typography>
        <TextField
            id="email" label="이메일" type="email" required autoComplete="email" value={form.email}
            onChange={(event) => handleChange('email', event.target.value)}
            error={!!errors.email} helperText={errors.email}
        />
        <TextField
            id="password" label="비밀번호" type="password" required autoComplete="new-password" value={form.password}
            onChange={(event) => handleChange('password', event.target.value)}
                  error={!!errors.password} helperText={errors.password || `${PASSWORD_MIN}~${PASSWORD_MAX}자, 영문·숫자 포함`}
        />
        <TextField
            id="passwordConfirm" label="비밀번호 확인" type="password" required autoComplete="new-password" value={form.passwordConfirm}
            onChange={(event) => handleChange('passwordConfirm', event.target.value)}
            error={!!errors.passwordConfirm} helperText={errors.passwordConfirm}
        />
        <Button type="submit" variant="contained" size="large">가입하기</Button>
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
            이미 회원이신가요?{' '}
            <Link component="button" type="button" onClick={() => onNavigate('login')} sx={{ fontWeight: 700, verticalAlign: 'baseline' }}>로그인</Link>
        </Typography>
    </Box>

    return <OpenBook left={left} right={right} />
}

export default SignUp
