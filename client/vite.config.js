import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { spawn } from 'child_process'
import http from 'http'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function autoBackendPlugin() {
  return {
    name: 'auto-backend-plugin',
    configureServer() {
      // 1. Check if backend is already listening on port 5000
      const req = http.get('http://localhost:5000/api/health', () => {
        console.log('\x1b[32m%s\x1b[0m', '✅ [Vite] Backend API server is active on http://localhost:5000');
      });

      req.on('error', () => {
        console.log('\x1b[33m%s\x1b[0m', '⚡ [Vite] Backend server not running on port 5000. Auto-starting Node.js Backend API...');
        const serverDir = path.resolve(__dirname, '../server');
        const child = spawn('node', ['server.js'], {
          cwd: serverDir,
          stdio: 'inherit',
          shell: true,
        });

        child.on('error', (err) => {
          console.error('❌ Failed to auto-start backend:', err);
        });

        process.on('exit', () => child.kill());
      });

      // 2. Check if BaseX XML is running on port 8080
      const basexReq = http.get('http://localhost:8080/', () => {});
      basexReq.on('error', () => {
        try {
          const javaExe = 'C:\\Program Files\\Microsoft\\jdk-21.0.12.101-hotspot\\bin\\java.exe';
          const cp = 'C:\\Users\\Admin\\basex\\BaseX.jar;C:\\Users\\Admin\\basex\\lib\\custom\\*;C:\\Users\\Admin\\basex\\lib\\*';
          spawn(javaExe, ['-cp', cp, 'org.basex.BaseXHTTP'], {
            cwd: 'C:\\Users\\Admin\\basex',
            detached: true,
            stdio: 'ignore',
            shell: true,
          }).unref();
        } catch (e) {}
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), autoBackendPlugin()],
})
