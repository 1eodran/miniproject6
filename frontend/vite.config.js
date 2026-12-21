import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// AI 표지 생성은 백엔드(POST /api/v1/covers/generate)로 옮겨서 Vite 서버 플러그인은 없음
export default defineConfig({
  plugins: [react()],
})