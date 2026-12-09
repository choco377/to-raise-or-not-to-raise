import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' makes every built asset path relative, so the site works at
// https://<user>.github.io/<repo>/ (a subdirectory) without knowing the repo name.
export default defineConfig({
  base: './',
  plugins: [react()],
});
