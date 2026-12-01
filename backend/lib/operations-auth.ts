import "server-only";

import { cookies, headers } from "next/headers";
import { isCurrentLoginSession } from "@/lib/admin-accounts";
import { SESSION_COOKIE_NAME, verifyUserSession } from "@/lib/session";
import { resolveMobileAccessToken } from '@/lib/mobile-sessions';

export async function getOperationsSession(request?: Request) {
  const authorization=(request?.headers.get('authorization') || (await headers()).get('authorization'));
  if(authorization?.startsWith('Bearer ')) {
    const path=request ? new URL(request.url).pathname : '';
    const method=request?.method.toUpperCase();
    const riderMobileRoute = path === '/api/mobile/auth/me'
      || (path === '/api/dashboard/rider/notifications' && ['GET','PATCH'].includes(method || ''))
      || (/^\/api\/dashboard\/tasks\/[A-Za-z0-9_-]+(?:\/collection)?$/.test(path) && ['PATCH','POST'].includes(method || ''));
    if (!riderMobileRoute || !request) return null;
    return resolveMobileAccessToken(authorization.slice(7).trim());
  }
  const cookieStore = await cookies();
  const session = verifyUserSession(cookieStore.get(SESSION_COOKIE_NAME)?.value);
  if (!session || !await isCurrentLoginSession(session)) return null;
  return session;
}

export function hasValidRequestOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const requestUrl = new URL(request.url);
    const host = request.headers.get("host");
    // Next.js can build request.url with the server's internal hostname.
    const expectedOrigin = host ? new URL(`${requestUrl.protocol}//${host}`).origin : requestUrl.origin;
    return origin === expectedOrigin;
  } catch {
    return false;
  }
}
