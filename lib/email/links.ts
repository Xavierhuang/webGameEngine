/** Authentication links must use a trusted origin even behind a reverse proxy. */
export function accountLink(path: '/auth/reset-password' | '/auth/verify-parent' | '/parent/consent', token: string, requestOrigin: string) {
  const configured = process.env.LINGPLAY_PUBLIC_URL?.trim();
  const origin = configured || (process.env.NODE_ENV === 'production' ? 'https://play.lingcode.dev' : requestOrigin);
  const url = new URL(path, origin);
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))) {
    throw new Error('Set LINGPLAY_PUBLIC_URL to the public HTTPS origin.');
  }
  url.searchParams.set('token', token);
  return url.href;
}
