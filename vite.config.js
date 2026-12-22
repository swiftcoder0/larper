import { stat } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { defineConfig, loadEnv } from 'vite';

/**
 * Local dev plugin so POST /api/distractions and POST /api/coach
 * work seamlessly inside `npm run dev` (mirrors Vercel serverless functions).
 */
function localApiPlugin(mode) {
  const env = loadEnv(mode, process.cwd(), '');
  for (const k of ['GEMINI_API_KEY', 'GROQ_API_KEY', 'OPENAI_API_KEY']) {
    if (env[k] && !process.env[k]) process.env[k] = env[k];
  }
  return {
    name: 'local-api-middleware',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) return next();
        const route = req.url.split('?')[0];
        if (route !== '/api/distractions' && route !== '/api/coach') return next();

        if (req.method === 'OPTIONS') {
          res.statusCode = 204;
          res.end();
          return;
        }
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        let raw = '';
        for await (const chunk of req) raw += chunk;
        let body = {};
        try {
          body = raw ? JSON.parse(raw) : {};
        } catch {
          body = {};
        }

        const modPath = route === '/api/distractions' ? './api/distractions.js' : './api/coach.js';
        try {
          const file = resolve(server.config.root, modPath);
          const url = pathToFileURL(file);
          url.searchParams.set("v", String((await stat(file)).mtimeMs));
          const mod = await import(url.href);
          const mockReq = { method: 'POST', body, headers: req.headers };
          const mockRes = {
            statusCode: 200,
            headers: { 'Content-Type': 'application/json' },
            setHeader(k, v) { this.headers[k] = v; },
            status(code) { this.statusCode = code; return this; },
            json(payload) {
              res.statusCode = this.statusCode;
              for (const [k, v] of Object.entries(this.headers)) res.setHeader(k, v);
              res.end(JSON.stringify(payload));
            },
            end(txt) {
              res.statusCode = this.statusCode;
              res.end(txt);
            }
          };
          await mod.default(mockReq, mockRes);
        } catch (err) {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ source: 'offline', error: String(err?.message || err) }));
        }
      });
    }
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [localApiPlugin(mode)],
  server: {
    port: 5173
  },
  build: {
    outDir: 'dist',
    target: 'es2020'
  }
}));
