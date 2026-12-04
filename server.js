const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
require('dotenv').config();

const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || '127.0.0.1';
const distDirectory = path.resolve(__dirname, 'dist');
const maxBodyBytes = 16 * 1024;
const rateLimitWindowMs = 15 * 60 * 1000;
const rateLimitMax = 5;
const requestsByIp = new Map();
const allowedTopics = new Set([
  'Job opportunity',
  'Freelance project',
  'Collaboration',
  'Just saying hi'
]);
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

function isRateLimited(ip) {
  const now = Date.now();
  const record = requestsByIp.get(ip);
  if (!record || now >= record.resetAt) {
    requestsByIp.set(ip, { count: 1, resetAt: now + rateLimitWindowMs });
    return false;
  }
  record.count += 1;
  return record.count > rateLimitMax;
}

async function sendEmail(request, response) {
  const { EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PUBLIC_KEY, EMAILJS_PRIVATE_KEY } = process.env;
  if (!EMAILJS_SERVICE_ID || !EMAILJS_TEMPLATE_ID || !EMAILJS_PUBLIC_KEY || !EMAILJS_PRIVATE_KEY) {
    sendJson(response, 503, { error: 'Email is not configured on the server yet.' });
    return;
  }

  let payload;
  try {
    payload = await readJson(request);
  } catch (error) {
    sendJson(response, error.statusCode || 400, { error: error.message });
    return;
  }

  const templateParams = {
    Your_name: typeof payload.Your_name === 'string' ? payload.Your_name.trim() : '',
    Your_email: typeof payload.Your_email === 'string' ? payload.Your_email.trim() : '',
    "What's_it_about?": typeof payload["What's_it_about?"] === 'string' ? payload["What's_it_about?"].trim() : '',
    Message: typeof payload.Message === 'string' ? payload.Message.trim() : ''
  };
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!templateParams.Your_name || templateParams.Your_name.length > 100 ||
      !validEmail.test(templateParams.Your_email) || templateParams.Your_email.length > 254 ||
      !allowedTopics.has(templateParams["What's_it_about?"]) ||
      templateParams.Message.length < 10 || templateParams.Message.length > 5000) {
    sendJson(response, 400, { error: 'Please check your name, email, topic, and message.' });
    return;
  }

  const ip = request.socket.remoteAddress || 'unknown';
  if (isRateLimited(ip)) {
    sendJson(response, 429, { error: 'Too many messages were sent. Please try again later.' });
    return;
  }

  let origin;
  try {
    const parsedOrigin = new URL(request.headers.origin);
    if (parsedOrigin.host.toLowerCase() === (request.headers.host || '').toLowerCase()) {
      origin = parsedOrigin.origin;
    }
  } catch {}

  try {
    const headers = { 'content-type': 'application/json' };
    if (origin) headers.origin = origin;
    const emailResponse = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        service_id: EMAILJS_SERVICE_ID,
        template_id: EMAILJS_TEMPLATE_ID,
        user_id: EMAILJS_PUBLIC_KEY,
        accessToken: EMAILJS_PRIVATE_KEY,
        template_params: templateParams
      })
    });

    if (!emailResponse.ok) {
      let providerError = await emailResponse.text().catch(() => '');
      [EMAILJS_PRIVATE_KEY, EMAILJS_PUBLIC_KEY, ...Object.values(templateParams)].forEach(value => {
        if (value) providerError = providerError.split(value).join('[redacted]');
      });
      console.error('Email provider returned status', emailResponse.status, providerError.replace(/\s+/g, ' ').slice(0, 240));
      if (/API access is disabled for this account/i.test(providerError)) {
        sendJson(response, 503, { error: 'EmailJS Hybrid API access is disabled. Enable it in Account Security, then try again: https://dashboard.emailjs.com/admin/account/security' });
        return;
      }
      sendJson(response, 502, { error: 'The email service could not send your message. Please try again later.' });
      return;
    }
    sendJson(response, 200, { ok: true });
  } catch (error) {
    console.error('Email provider request failed:', error.message);
    sendJson(response, 502, { error: 'The email service is temporarily unavailable. Please try again later.' });
  }
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
  if (request.method === 'POST' && url.pathname === '/api/send-email') {
    await sendEmail(request, response);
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
