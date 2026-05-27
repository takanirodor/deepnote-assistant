import { defineConfig } from 'electron-vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const currentDir = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  main: {
    build: {
      rollupOptions: {
        input: resolve(currentDir, 'electron/main.ts')
      }
    }
  },
  preload: {
    build: {
      rollupOptions: {
        input: resolve(currentDir, 'electron/preload.ts')
      }
    }
  },
  renderer: {
    root: currentDir,
    plugins: [react()],
    build: {
      rollupOptions: {
        input: resolve(currentDir, 'index.html')
      }
    }
  }
});
