// Adapts a Next.js Request to the api-handler's req/res shape and back to a Response.
import { handleApiRequest } from './api-handler.js';

export function fakeRes() {
  return { status: 200, headers: {}, body: '',
    writeHead(code, h) { this.status = code; if (h) Object.assign(this.headers, h); return this; },
    setHeader(k, v) { this.headers[k] = v; },
    end(b) { this.body = b ?? ''; } };
}

export async function handleNextRequest(request) {
  const rawBody = ['POST', 'PUT', 'PATCH'].includes(request.method) ? await request.text() : '';
  const headers = {}; request.headers.forEach((v, k) => { headers[k] = v; });
  if (!headers.host) headers.host = new URL(request.url).host;
  const req = { method: request.method, url: request.url, headers, rawBody,
    socket: { remoteAddress: headers['cf-connecting-ip'] || headers['x-forwarded-for'] || '' } };
  const res = fakeRes();
  await handleApiRequest(req, res);
  return new Response(res.body ?? '', { status: res.status, headers: res.headers });
}
