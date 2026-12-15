import { NextRequest, NextResponse } from "next/server";

const DEFAULT_ORIGIN = process.env.NEXT_PUBLIC_ITSUPPORT_URL || "https://dumalnext-itsupport.vercel.app";
const ALLOWED_ORIGINS = new Set([
  "https://dumalnext.vercel.app",
  "https://dumalnext-student.vercel.app",
  "https://dumalnext-teacher.vercel.app",
  "https://dumalnext-admin.vercel.app",
  "https://dumalnext-itsupport.vercel.app",
  "https://dumalnext-it-support.vercel.app",
]);

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isProd = process.env.NODE_ENV === "production";

  const cspHeader = [
    "default-src 'self'",
    isProd
      ? `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`
      : `script-src 'self' 'nonce-${nonce}' 'unsafe-eval'`,
    `style-src 'self' 'nonce-${nonce}' https://fonts.googleapis.com`,
    "img-src 'self' data: blob: https://*.supabase.co",
    "font-src 'self' data: https://fonts.gstatic.com",
    isProd
      ? "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://dumalnext.vercel.app https://dumalnext-student.vercel.app https://dumalnext-teacher.vercel.app https://dumalnext-admin.vercel.app https://dumalnext-itsupport.vercel.app https://dumalnext-it-support.vercel.app"
      : "connect-src 'self' http://localhost:* ws://localhost:* https://*.supabase.co wss://*.supabase.co https://dumalnext.vercel.app https://dumalnext-student.vercel.app https://dumalnext-teacher.vercel.app https://dumalnext-admin.vercel.app https://dumalnext-itsupport.vercel.app https://dumalnext-it-support.vercel.app",
    "frame-src 'self' data: blob: https://*.supabase.co https://www.youtube-nocookie.com",
    "media-src 'self' data: blob: https://*.supabase.co",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isProd ? ["upgrade-insecure-requests"] : []),
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", cspHeader);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  const reqOrigin = request.headers.get("origin");
  const allowOrigin = reqOrigin && ALLOWED_ORIGINS.has(reqOrigin) ? reqOrigin : DEFAULT_ORIGIN;

  response.headers.set("Content-Security-Policy", cspHeader);
  if (isProd) {
    response.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  }
  response.headers.set("Access-Control-Allow-Origin", allowOrigin);
  response.headers.set("Vary", "Origin");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-XSS-Protection", "1; mode=block");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()");
  response.headers.set("X-Permitted-Cross-Domain-Policies", "none");
  response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate, private");
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  response.headers.set("CDN-Cache-Control", "no-store");
  response.headers.set("Vercel-CDN-Cache-Control", "no-store");

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|icon-192\\.png|icon-512\\.png|apple-touch-icon\\.png|dumalneg-logo\\.png|manifest\\.json|sw\\.js).*)",
  ],
};
