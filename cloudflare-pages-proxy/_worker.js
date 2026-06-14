const ORIGIN = 'http://34.70.67.118.sslip.io';
const PUBLIC_HOST = 'deokjilmarket.pages.dev';

export default {
  async fetch(request) {
    const incomingUrl = new URL(request.url);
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
