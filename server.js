const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
require('dotenv').config();
const { sendEmail } = require('./email-service');

const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || '127.0.0.1';
const distDirectory = path.resolve(__dirname, 'dist');
const maxBodyBytes = 16 * 1024;
const publicFiles = new Map([
  ['/', ['Prathmesh Chaudhari final.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/script.js', ['script.js', 'text/javascript; charset=utf-8']]
]);
const contentTypes = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.webp', 'image/webp'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.woff2', 'font/woff2'],
  ['.ico', 'image/x-icon']
]);

function sendJson(response, status, payload) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(payload));
}

async function serveBuiltFile(pathname, response) {
  let filePath;
  try {
    const relativePath = decodeURIComponent(pathname === '/' ? '/index.html' : pathname);
    filePath = path.resolve(distDirectory, `.${relativePath}`);
  } catch {
    return false;
  }
  if (!filePath.startsWith(`${distDirectory}${path.sep}`)) return false;

  let contents;
  try {
    contents = await fs.readFile(filePath);
  } catch {
    if (path.extname(filePath)) return false;
    try {
      filePath = path.join(distDirectory, 'index.html');
      contents = await fs.readFile(filePath);
    } catch {
      return false;
    }
  }

  response.writeHead(200, {
    'content-type': contentTypes.get(path.extname(filePath)) || 'application/octet-stream',
    'x-content-type-options': 'nosniff'
  });
  response.end(contents);
  return true;
}

async function readJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > maxBodyBytes) {
      const error = new Error('Request is too large.');
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    const error = new Error('Invalid request body.');
    error.statusCode = 400;
    throw error;
  }
}

async function handleSendEmail(request, response) {
  let payload;
  try {
    payload = await readJson(request);
  } catch (error) {
    sendJson(response, error.statusCode || 400, { error: error.message });
    return;
  }

  const result = await sendEmail(payload, {
    ip: request.socket.remoteAddress,
    origin: request.headers.origin,
    host: request.headers.host
  });
  sendJson(response, result.status, result.body);
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
  if (request.method === 'POST' && url.pathname === '/api/send-email') {
    await handleSendEmail(request, response);
    return;
  }

  if (request.method === 'GET' && await serveBuiltFile(url.pathname, response)) return;

  const file = publicFiles.get(url.pathname);
  if (request.method === 'GET' && file) {
    try {
      const contents = await fs.readFile(path.join(__dirname, file[0]));
      response.writeHead(200, {
        'content-type': file[1],
        'x-content-type-options': 'nosniff'
      });
      response.end(contents);
    } catch {
      sendJson(response, 500, { error: 'Unable to load the website.' });
    }
    return;
  }

  sendJson(response, 404, { error: 'Not found.' });
});

server.listen(port, host, () => {
  console.log(`Portfolio available at http://${host}:${port}`);
});
