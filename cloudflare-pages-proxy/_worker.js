const ORIGIN = 'http://34.70.67.118.sslip.io';
const PUBLIC_HOST = 'deokjilmarket.pages.dev';
const BLOCKED_PATHS = [
  '/.env',
  '/wp-admin',
  '/wp-login',
  '/xmlrpc.php',
  '/phpmyadmin',
  '/server-status',
];
const BLOCKED_PATTERNS = [
  /\.\./,
  /%2e/i,
  /%2f/i,
  /%5c/i,
  /file:/i,
  /\/etc\/passwd/i,
  /localhost/i,
  /127\./,
  /0\.0\.0\.0/,
  /ip6-localhost/i,
  /metadata\.google/i,
  /resource=/i,
  /asset=/i,
  /lang=/i,
  /template=/i,
  /page=/i,
];

function isSuspiciousRequest(url) {
  const path = url.pathname.toLowerCase();
  const target = `${url.pathname}${url.search}`;

  return BLOCKED_PATHS.some((blockedPath) => path.startsWith(blockedPath)) ||
    BLOCKED_PATTERNS.some((pattern) => pattern.test(target));
}

const worker = {
  async fetch(request) {
    const incomingUrl = new URL(request.url);

    if (isSuspiciousRequest(incomingUrl)) {
      return new Response('Blocked', {
        status: 403,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'X-Deokjil-Pages-Proxy': 'blocked',
        },
      });
    }

    const originUrl = new URL(incomingUrl.pathname + incomingUrl.search, ORIGIN);
    const headers = new Headers(request.headers);

    headers.delete('Host');
    headers.delete('CF-Connecting-IP');
    headers.delete('CF-IPCountry');
    headers.delete('CF-Ray');
    headers.delete('CF-Visitor');
    headers.set('X-Forwarded-Host', incomingUrl.host);
    headers.set('X-Forwarded-Proto', 'https');
    headers.set('X-Deokjil-Pages-Proxy', '1');

    const originRequest = new Request(originUrl, {
      method: request.method,
      headers,
      body: request.body,
      redirect: 'manual',
      cf: request.cf,
    });
    const response = await fetch(originRequest);
    const responseHeaders = new Headers(response.headers);
    const location = responseHeaders.get('Location');

    if (location) {
      responseHeaders.set('Location', location.replace(ORIGIN, `https://${PUBLIC_HOST}`));
    }

    responseHeaders.set('X-Deokjil-Pages-Proxy', '1');

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
    });
  },
};

export default worker;
