const { sendEmail } = require('../email-service');

module.exports = async function (request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return response.status(405).json({ error: 'Method not allowed.' });
  }

  const forwardedHost = request.headers['x-forwarded-host'] || request.headers.host;
  const forwardedFor = request.headers['x-forwarded-for'];
  const ip = typeof forwardedFor === 'string' ? forwardedFor.split(',')[0].trim() : request.socket.remoteAddress;
  const result = await sendEmail(request.body, {
    ip,
    origin: request.headers.origin,
    host: forwardedHost
  });
  return response.status(result.status).json(result.body);
};

module.exports.config = {
  api: { bodyParser: { sizeLimit: '16kb' } }
};