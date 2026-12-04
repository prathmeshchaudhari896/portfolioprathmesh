const rateLimitWindowMs = 15 * 60 * 1000;
const rateLimitMax = 5;
const requestsByIp = new Map();
const allowedTopics = new Set([
  'Job opportunity',
  'Freelance project',
  'Collaboration',
  'Just saying hi'
]);

function isRateLimited(ip) {
  if (!ip) return false;
  const now = Date.now();
  const record = requestsByIp.get(ip);
  if (!record || now >= record.resetAt) {
    requestsByIp.set(ip, { count: 1, resetAt: now + rateLimitWindowMs });
    return false;
  }
  record.count += 1;
  return record.count > rateLimitMax;
}

async function sendEmail(payload, requestContext = {}) {
  const { EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PUBLIC_KEY, EMAILJS_PRIVATE_KEY } = process.env;
  if (!EMAILJS_SERVICE_ID || !EMAILJS_TEMPLATE_ID || !EMAILJS_PUBLIC_KEY || !EMAILJS_PRIVATE_KEY) {
    return { status: 503, body: { error: 'Email is not configured on the server yet.' } };
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { status: 400, body: { error: 'Invalid request body.' } };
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
    return { status: 400, body: { error: 'Please check your name, email, topic, and message.' } };
  }

  if (isRateLimited(requestContext.ip)) {
    return { status: 429, body: { error: 'Too many messages were sent. Please try again later.' } };
  }

  let origin;
  try {
    const parsedOrigin = new URL(requestContext.origin);
    if (parsedOrigin.host.toLowerCase() === (requestContext.host || '').toLowerCase()) {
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
        return { status: 503, body: { error: 'EmailJS Hybrid API access is disabled. Enable it in Account Security, then try again: https://dashboard.emailjs.com/admin/account/security' } };
      }
      return { status: 502, body: { error: 'The email service could not send your message. Please try again later.' } };
    }
    return { status: 200, body: { ok: true } };
  } catch (error) {
    console.error('Email provider request failed:', error.message);
    return { status: 502, body: { error: 'The email service is temporarily unavailable. Please try again later.' } };
  }
}

module.exports = { sendEmail };