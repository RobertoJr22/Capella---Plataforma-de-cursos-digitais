/**
 * Servidor de demonstração: serve o build do React e encaminha a API do Laravel
 * pelo mesmo endereço, para poder ser partilhado através de um túnel
 * (ex.: Cloudflare Tunnel) sem problemas de CORS.
 *
 * Uso (na pasta frontend):
 *   npm run build:demo     -> gera build-demo/ com a API em /api
 *   npm run demo           -> http://localhost:4000 (Laravel tem de estar em 127.0.0.1:8000)
 */
const path = require('path');
const express = require('express');
const compression = require('compression');
const { createProxyMiddleware } = require('http-proxy-middleware');

const PORT = Number(process.env.PORT || 4000);
const API_TARGET = process.env.API_TARGET || 'http://127.0.0.1:8000';
const BUILD_DIR = path.join(__dirname, '..', 'build-demo');

function publicProto(req) {
  const forwarded = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  if (forwarded) return forwarded;
  if (String(req.headers['cf-visitor'] || '').includes('https')) return 'https';
  return 'http';
}

const app = express();
app.disable('x-powered-by');

// API e ficheiros públicos (capas) -> Laravel, mantendo o endereço público
app.use(
  createProxyMiddleware(['/api', '/storage'], {
    target: API_TARGET,
    changeOrigin: false,
    logLevel: 'warn',
    onProxyReq(proxyReq, req) {
      const proto = publicProto(req);
      proxyReq.setHeader('X-Forwarded-Proto', proto);
      proxyReq.setHeader('X-Forwarded-Host', req.headers.host || '');
      proxyReq.setHeader('X-Forwarded-Port', proto === 'https' ? '443' : String(PORT));
      proxyReq.setHeader('X-Forwarded-For', req.headers['cf-connecting-ip'] || req.socket.remoteAddress || '');
    },
  })
);

app.use(compression());
app.use(express.static(BUILD_DIR, { index: false, maxAge: '1h' }));
// SPA: qualquer outra rota devolve o index.html
app.get('*', (req, res) => res.sendFile(path.join(BUILD_DIR, 'index.html')));

app.listen(PORT, () => console.log(`Demo em http://localhost:${PORT} (API: ${API_TARGET})`));
