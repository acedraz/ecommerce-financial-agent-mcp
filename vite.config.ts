import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Caminhos relativos: o build funciona em qualquer hospedagem estática
  // (GitHub Pages, Netlify, Vercel) sem configurar a URL base.
  base: './',
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
