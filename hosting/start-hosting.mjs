#!/usr/bin/env node
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function parseCliArgs(argv) {
  const args = {
    localOnly: argv.includes('--local'),
    forceRebuild: argv.includes('--rebuild'),
    port: Number(process.env.PORT) || 4173,
  };
  const portIdx = argv.indexOf('--port');
  if (portIdx !== -1 && argv[portIdx + 1]) {
    const parsed = Number(argv[portIdx + 1]);
    if (Number.isInteger(parsed) && parsed > 0 && parsed < 65536) {
      args.port = parsed;
    }
  }
  return args;
}

function getLanIpAddress() {
  const interfaces = os.networkInterfaces();
  for (const entries of Object.values(interfaces)) {
    if (!Array.isArray(entries)) continue;
    for (const info of entries) {
      if (info.family === 'IPv4' && !info.internal) {
        return info.address;
      }
    }
  }
  return '';
}

function ensureDistBuilt(forceRebuild) {
  const indexHtml = path.join(DIST_DIR, 'index.html');
  if (!forceRebuild && fs.existsSync(indexHtml)) {
    return;
  }
  console.log('\n[AniMe Hosting] Сборка production-версии проекта (npm run build)...');
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const result = spawnSync(npmCmd, ['run', 'build'], {
    cwd: ROOT_DIR,
    stdio: 'inherit',
  });
  if (result.status !== 0 || !fs.existsSync(indexHtml)) {
    console.error('[AniMe Hosting] Ошибка сборки. Убедитесь, что выполнены npm install и npm run build.');
    process.exit(1);
  }
}

function resolveSafeFilePath(requestUrl) {
  const rawPathname = (requestUrl || '/').split('?')[0];
  let decoded = '/';
  try {
    decoded = decodeURIComponent(rawPathname);
  } catch {
    return null;
  }
  const normalized = path.posix.normalize(decoded);
  const relative = normalized.replace(/^\/+/, '');
  const candidate = path.resolve(DIST_DIR, relative || 'index.html');
  const isInsideDist =
    candidate === DIST_DIR || candidate.startsWith(DIST_DIR + path.sep);
  if (!isInsideDist) return null;

  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return candidate;
  }
  if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
    const nestedIndex = path.join(candidate, 'index.html');
    if (fs.existsSync(nestedIndex)) return nestedIndex;
  }

  if (!path.extname(relative)) {
    return path.join(DIST_DIR, 'index.html');
  }
  return null;
}

function createStaticServer() {
  return http.createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
      return;
    }

    const filePath = resolveSafeFilePath(req.url);
    if (!filePath || !fs.existsSync(filePath)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const cacheControl =
      ext === '.html' ? 'no-cache' : 'public, max-age=3600';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': cacheControl,
      'X-Content-Type-Options': 'nosniff',
    });

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    const stream = fs.createReadStream(filePath);
    stream.on('error', () => {
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      }
      res.end('Internal Server Error');
    });
    stream.pipe(res);
  });
}

function hasBinary(binName) {
  const check = spawnSync(binName, ['--version'], { stdio: 'ignore' });
  return check.status === 0;
}

function startPublicTunnel(port) {
  const cloudflaredBin = process.platform === 'win32' ? 'cloudflared.exe' : 'cloudflared';
  if (hasBinary(cloudflaredBin)) {
    console.log('\n[AniMe Hosting] Запуск быстрого HTTPS-туннеля Cloudflare...');
    const child = spawn(
      cloudflaredBin,
      ['tunnel', '--url', `http://127.0.0.1:${port}`, '--no-autoupdate'],
      { cwd: ROOT_DIR, stdio: ['ignore', 'pipe', 'pipe'] }
    );
    let printedUrl = false;
    const handleOutput = (chunk) => {
      const text = chunk.toString('utf8');
      const match = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
      if (match && !printedUrl) {
        printedUrl = true;
        console.log('\n============================================================');
        console.log(`  Публичная ссылка для преподавателя: ${match[0]}`);
        console.log('============================================================\n');
        console.log('Не закрывайте это окно, пока преподаватель смотрит сайт.');
      }
    };
    child.stdout.on('data', handleOutput);
    child.stderr.on('data', handleOutput);
    return child;
  }

  console.log('\n[AniMe Hosting] cloudflared не найден — запускаем публичный туннель через npx localtunnel...');
  console.log('(Для мгновенной ссылки без пароля можно установить Cloudflare Tunnel: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/)\n');
  const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const child = spawn(npxCmd, ['--yes', 'localtunnel', '--port', String(port)], {
    cwd: ROOT_DIR,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.on('data', (chunk) => {
    const text = chunk.toString('utf8').trim();
    if (!text) return;
    const match = text.match(/https:\/\/[^\s]+/i);
    if (match) {
      console.log('\n============================================================');
      console.log(`  Публичная ссылка для преподавателя: ${match[0]}`);
      console.log('============================================================\n');
      console.log('Не закрывайте это окно, пока преподаватель смотрит сайт.');
    } else {
      console.log(text);
    }
  });
  child.stderr.on('data', (chunk) => {
    const text = chunk.toString('utf8').trim();
    if (text) console.error(text);
  });
  return child;
}

function main() {
  const { localOnly, forceRebuild, port } = parseCliArgs(process.argv.slice(2));
  ensureDistBuilt(forceRebuild);

  const server = createStaticServer();
  let tunnelChild = null;

  const shutdown = () => {
    console.log('\n[AniMe Hosting] Остановка сервера...');
    if (tunnelChild && !tunnelChild.killed) {
      tunnelChild.kill('SIGTERM');
    }
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 1500).unref();
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  server.listen(port, '0.0.0.0', () => {
    const lanIp = getLanIpAddress();
    console.log('\n[AniMe Hosting] Локальный сервер успешно запущен!');
    console.log(`  • На этом ПК:        http://localhost:${port}`);
    if (lanIp) {
      console.log(`  • В локальной сети:  http://${lanIp}:${port}`);
    }
    if (localOnly) {
      console.log('  • Режим: только локальный сервер (--local). Нажмите Ctrl+C для выхода.\n');
    } else {
      tunnelChild = startPublicTunnel(port);
    }
  });
}

main();
