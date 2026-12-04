import { defineConfig } from 'vite';

const suppliedBase = process.env.NEXT_PUBLIC_BASE_PATH || '/';
const base = suppliedBase.replace(/\/+$/, '') + '/';

export default defineConfig({
  base,
  build: {
    outDir: 'dist/frontend',
    rollupOptions: {
      input: ['index.html', 'game-friction.html', 'game-coulomb.html'],
    },
  },
});
