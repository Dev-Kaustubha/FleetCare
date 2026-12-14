import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Port 3000 matches Supabase's default "Site URL", so email links work out of the box.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 3000 },
})
