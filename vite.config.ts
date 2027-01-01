import { defineConfig } from 'vite';
import { resolve } from 'path';
import { lanMultiplayerPlugin } from './server/lanMultiplayerPlugin';

export default defineConfig({
  base: './',
  plugins: [lanMultiplayerPlugin()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        supershots: resolve(__dirname, 'supershots.html'),
      },
    },
  },
  server: {
    port: 5178,
    host: true,
  },
  preview: {
    port: 5178,
    host: true,
  },
});
