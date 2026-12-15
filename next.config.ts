import type { NextConfig } from "next";

const STUDENT_URL = process.env.NEXT_PUBLIC_STUDENT_URL || "https://dumalnext-student.vercel.app";
const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL || "https://dumalnext-admin.vercel.app";
const TEACHER_URL = process.env.NEXT_PUBLIC_TEACHER_URL || "https://dumalnext-teacher.vercel.app";
const ITSUPPORT_URL = process.env.NEXT_PUBLIC_ITSUPPORT_URL || "https://dumalnext-itsupport.vercel.app";
const SITE_ORIGIN = process.env.NEXT_PUBLIC_SITE_URL || "https://dumalnext.vercel.app";
const isProd = process.env.NODE_ENV === "production";

const cspDirectives = [
  "default-src 'self'",
  isProd ? "script-src 'self' 'unsafe-inline'" : "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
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

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: cspDirectives },
          ...(isProd
            ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]
            : []),
          { key: "Access-Control-Allow-Origin", value: SITE_ORIGIN },
          { key: "Vary", value: "Origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
          { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
        ],
      },
      {
        source: "/((?!_next/static|icon-192\\.png|icon-512\\.png|apple-touch-icon\\.png|dumalneg-logo\\.png|favicon\\.ico).*)",
        headers: [
          { key: "Cache-Control", value: "no-store, no-cache, must-revalidate, proxy-revalidate, private" },
          { key: "Pragma", value: "no-cache" },
          { key: "Expires", value: "0" },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/admin",
        destination: `${ADMIN_URL}/adjudication`,
      },
      {
        source: "/admin/:path*",
        destination: `${ADMIN_URL}/:path*`,
      },
      {
        source: "/teacher",
        destination: `${TEACHER_URL}`,
      },
      {
        source: "/teacher/:path*",
        destination: `${TEACHER_URL}/:path*`,
      },
      {
        source: "/it-support",
        destination: `${ITSUPPORT_URL}`,
      },
      {
        source: "/it-support/:path*",
        destination: `${ITSUPPORT_URL}/:path*`,
      },
      {
        source: "/enroll",
        destination: `${STUDENT_URL}/enroll`,
      },
      {
        source: "/track",
        destination: `${STUDENT_URL}/track`,
      },
    ];
  },
};

export default nextConfig;
