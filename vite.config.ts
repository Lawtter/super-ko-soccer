import { defineConfig } from 'vite';
import { lanMultiplayerPlugin } from './server/lanMultiplayerPlugin';

export default defineConfig({
  base: './',
  plugins: [lanMultiplayerPlugin()],
  server: {
    port: 5178,
    host: true,
  },
  preview: {
    port: 5178,
    host: true,
  },
});
