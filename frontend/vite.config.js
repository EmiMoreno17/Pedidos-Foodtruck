import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],

  // Configuración de los tests (Vitest + React Testing Library).
  // No afecta a npm run dev ni a npm run build.
  test: {
    // Simula el navegador.
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    // URL de la API fija para los tests: no dependen de frontend/.env ni del backend
    // (las respuestas de la API se simulan en cada test).
    env: { VITE_API_URL: 'http://api.test/api' },
    // Cada test empieza con las simulaciones y variables restablecidas.
    mockReset: true,
    unstubGlobals: true,
    unstubEnvs: true,
  },
})
