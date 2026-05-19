import proxyRequest from './_proxy.js';

export default function handler(req, res) {
  const path = Array.isArray(req.query.path) ? req.query.path.join('/') : String(req.query.path || '');
  return proxyRequest(req, res, path);
}
