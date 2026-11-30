import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'local-license',
      configureServer(server) {
        // The production build serves this same file at /LICENSE.txt.
        server.middlewares.use((request, response, next) => {
          if (request.url !== '/LICENSE.txt') return next();
          readFile(resolve(server.config.root, 'LICENSE'), 'utf8')
            .then(text => {
              response.setHeader('Content-Type', 'text/plain; charset=utf-8');
              response.end(text);
            })
            .catch(next);
        });
      },
    },
  ],
  test: { include: ['src/**/*.test.ts', 'tests/**/*.test.ts'], environment: 'node' },
});
