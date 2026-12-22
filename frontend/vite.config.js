import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // The chat backend (python app.py). Without it the assistant uses its offline guide.
    proxy: { '/api': 'http://127.0.0.1:5500' },
  },
})
