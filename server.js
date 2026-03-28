/**
 * Production Server — Attendance Scheduler
 * Serves static files + handles Excel export saving
 */

import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, 'dist');
const PORT = 5173;
const HOST = '127.0.0.1';

// MIME types
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const server = http.createServer((req, res) => {
  // Handle export API
  if (req.url === '/api/save-export' && req.method === 'POST') {
    handleSaveExport(req, res);
    return;
  }

  // Serve static files
  let filePath = path.join(DIST_DIR, req.url === '/' ? 'index.html' : req.url);

  // Security: prevent path traversal
  if (!filePath.startsWith(DIST_DIR)) {
    res.statusCode = 403;
    res.end('Forbidden');
    return;
  }

  // If file doesn't exist, serve index.html (SPA fallback)
  if (!fs.existsSync(filePath)) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  const ext = path.extname(filePath);
  const mime = MIME_TYPES[ext] || 'application/octet-stream';

  try {
    const content = fs.readFileSync(filePath);
    res.setHeader('Content-Type', mime);
    res.end(content);
  } catch {
    res.statusCode = 404;
    res.end('Not found');
  }
});

function handleSaveExport(req, res) {
  const chunks = [];
  req.on('data', chunk => chunks.push(chunk));
  req.on('end', () => {
    try {
      const body = JSON.parse(Buffer.concat(chunks).toString());
      const { filename, data } = body;

      // Create exports directory
      const exportsDir = path.join(__dirname, 'exports');
      if (!fs.existsSync(exportsDir)) {
        fs.mkdirSync(exportsDir, { recursive: true });
      }

      // Write file
      const filePath = path.join(exportsDir, filename);
      const buffer = Buffer.from(data, 'base64');
      fs.writeFileSync(filePath, buffer);

      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({
        success: true,
        path: filePath,
        size: buffer.length
      }));
    } catch (err) {
      res.statusCode = 500;
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
  });
}

server.listen(PORT, HOST, () => {
  console.log('');
  console.log('  ╔══════════════════════════════════════════╗');
  console.log('  ║   📋 Attendance Scheduler is running!    ║');
  console.log('  ╠══════════════════════════════════════════╣');
  console.log(`  ║   🌐 http://${HOST}:${PORT}/           ║`);
  console.log('  ║   📁 Exports → ./exports/               ║');
  console.log('  ║   ⏹  Press Ctrl+C to stop               ║');
  console.log('  ╚══════════════════════════════════════════╝');
  console.log('');
});
