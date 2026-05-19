import { Buffer } from 'node:buffer';
import process from 'node:process';

async function readBody(req) {
  if (req.method === 'GET' || req.method === 'HEAD') return undefined;

  const chunks = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  if (chunks.length === 0) return undefined;
  return Buffer.concat(chunks);
}

function buildTargetUrl(req, path = '') {
  const backendBase = process.env.BACKEND_URL || (process.env.NODE_ENV === 'production' ? '' : 'http://127.0.0.1:4000');
  if (!backendBase) {
    throw new Error('BACKEND_URL is not configured');
  }

  const backendUrl = new URL(backendBase);
  const normalizedBasePath = backendUrl.pathname.replace(/\/+$/, '');
  const normalizedPath = String(path || '').replace(/^\/+/, '');
  backendUrl.pathname = `${normalizedBasePath}/api${normalizedPath ? `/${normalizedPath}` : ''}`.replace(/\/{2,}/g, '/');
  return backendUrl;
}

async function proxyRequest(req, res, path = '') {
  try {
    const targetUrl = buildTargetUrl(req, path);
    const body = await readBody(req);
    const headers = new Headers();

    for (const [key, value] of Object.entries(req.headers)) {
      if (!value) continue;
      const normalizedKey = key.toLowerCase();
      if (['host', 'content-length', 'connection'].includes(normalizedKey)) continue;
      if (Array.isArray(value)) {
        for (const item of value) headers.append(key, item);
      } else {
        headers.set(key, value);
      }
    }

    const response = await fetch(targetUrl, {
      method: req.method,
      headers,
      body,
    });

    res.statusCode = response.status;
    for (const [key, value] of response.headers.entries()) {
      if (['content-encoding', 'content-length', 'transfer-encoding', 'connection'].includes(key.toLowerCase())) continue;
      res.setHeader(key, value);
    }

    const arrayBuffer = await response.arrayBuffer();
    res.end(Buffer.from(arrayBuffer));
  } catch (error) {
    res.statusCode = 500;
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ error: error instanceof Error ? error.message : 'Proxy request failed' }));
  }
}

export default proxyRequest;
