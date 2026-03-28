import { defineConfig } from 'vite';
import fs from 'fs';
import path from 'path';

// Vite plugin to handle file saving to project directory
function saveFilePlugin() {
  return {
    name: 'save-file-plugin',
    configureServer(server) {
      server.middlewares.use('/api/save-export', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end('Method not allowed');
          return;
        }

        const chunks = [];
        req.on('data', chunk => chunks.push(chunk));
        req.on('end', () => {
          try {
            const body = JSON.parse(Buffer.concat(chunks).toString());
            const { filename, data } = body;

            // Create exports directory
            const exportsDir = path.resolve(process.cwd(), 'exports');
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
      });
    }
  };
}

export default defineConfig({
  plugins: [saveFilePlugin()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    open: true
  },
  build: {
    outDir: 'dist'
  }
});
