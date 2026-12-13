import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import legacy from '@vitejs/plugin-legacy';
import { readFileSync } from 'node:fs';

// Versao unica: pubspec.yaml (ex: 1.0.4+29)
const appVersion = /^version:\s*([^\s+]+)/m.exec(readFileSync(new URL('../pubspec.yaml', import.meta.url), 'utf8'))?.[1] ?? '0.0.0';

// base './' e obrigatorio: webOS/Tizen carregam via file://
export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(appVersion) },
  plugins: [
    vue(),
    // TVs antigas (webOS 5 = Chromium 68, Tizen 5.5 = Chromium 69)
    legacy({ targets: ['chrome >= 68'], renderModernChunks: false }), // so bundle SystemJS: module scripts falham em file://
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // i18n compartilhado com o app Flutter (fonte unica)
      '@i18n': fileURLToPath(new URL('../assets/i18n', import.meta.url)),
      // videos de abertura compartilhados com o app Flutter (fonte unica)
      '@videos': fileURLToPath(new URL('../assets/videos', import.meta.url)),
    },
  },
  server: { fs: { allow: ['..'] } },
  build: { outDir: 'dist' },
});
