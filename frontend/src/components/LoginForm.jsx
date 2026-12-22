import { useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import OpenBook from './OpenBook'
import Logo from './Logo'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// 로그인 화면: 펼친 책 (왼쪽: 서재 소개 / 오른쪽: 입력칸)
// 입력 state는 폼 안에, 로그인 처리는 App에 알리기
function LoginForm({ onLogin, onNavigate }) {
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})

  function validate(values) {
    const newErrors = {}
    if (!values.email.trim()) newErrors.email = '이메일을 입력하세요.'
    else if (!EMAIL_PATTERN.test(values.email.trim())) newErrors.email = '이메일 형식이 올바르지 않습니다.'
    if (!values.password) newErrors.password = '비밀번호를 입력하세요.'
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
    onLogin({ email: form.email.trim(), password: form.password })
  }

  const left = <Box sx={{ my: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5, textAlign: 'center' }}>
    <Logo size={160} />
    <Typography color="text.secondary" sx={{ wordBreak: 'keep-all' }}>
      다시 오셨군요.<br />서재 문을 열고 읽던 책을 이어 보세요.<br />EKS 자동 배포 테스트
    </Typography>
  </Box>

  const right = <Box component="form" noValidate onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, maxWidth: 400, mx: 'auto' }}>
    <Typography variant="h5" component="h1">로그인</Typography>
    <TextField
      id="email" label="이메일" type="email" required autoComplete="email" value={form.email}
      onChange={(event) => handleChange('email', event.target.value)}
      error={!!errors.email} helperText={errors.email}
    />
    <TextField
      id="password" label="비밀번호" type="password" required autoComplete="current-password" value={form.password}
      onChange={(event) => handleChange('password', event.target.value)}
      error={!!errors.password} helperText={errors.password}
    />
    <Button type="submit" variant="contained" size="large">로그인</Button>
    <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
      아직 회원이 아니신가요?{' '}
      <Link component="button" type="button" onClick={() => onNavigate('signup')} sx={{ fontWeight: 700, verticalAlign: 'baseline' }}>회원가입</Link>
    </Typography>
  </Box>

  return <OpenBook left={left} right={right} />
}

export default LoginForm
