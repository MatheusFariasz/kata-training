import { existsSync } from 'node:fs'
import { defineConfig, devices } from '@playwright/test'

// Os testes de ponta a ponta usam sempre o Supabase local (nunca o projeto real).
// `.env.test.local` (fora do Git) traz VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY e
// SUPABASE_SECRET_KEY do `supabase start`.
if (existsSync('.env.test.local')) process.loadEnvFile('.env.test.local')

// Fluxos de ponta a ponta num celular emulado. Rodar com: npm run e2e
export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://localhost:5173', trace: 'on-first-retry' },
  projects: [
    { name: 'android', use: { ...devices['Pixel 7'] } },
    { name: 'iphone', use: { ...devices['iPhone 14'] } },
  ],
  webServer: {
    command: 'npm run dev -- --mode test',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
  },
})
