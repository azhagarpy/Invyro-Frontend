import { rewrite } from '@vercel/functions';

export const config = {
  matcher: ['/api', '/api/:path*'],
  runtime: 'nodejs',
};

export default function middleware(request) {
  const sourceUrl = new URL(request.url);
  const suffix = sourceUrl.pathname.replace(/^\/api/, '');
  const backendUrl = new URL(sourceUrl.origin);
  backendUrl.pathname = `/_/backend/api${suffix}`;
  backendUrl.search = sourceUrl.search;

  return rewrite(backendUrl);
}
