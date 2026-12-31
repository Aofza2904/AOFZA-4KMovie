import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Deploy at the domain root on Vercel (not /netflix-clone/).
export default defineConfig({
  plugins: [react()],
  base: '/',
})
