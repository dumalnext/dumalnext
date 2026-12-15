"use client";

import React, { useEffect, useState } from "react";

export default function TransportSecurityBanner() {
  const [insecureUrl, setInsecureUrl] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const { protocol, hostname, href } = window.location;
    const isLocal =
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "[::1]" ||
      hostname.endsWith(".localhost");

    if (protocol !== "https:" && !isLocal) {
      setInsecureUrl(href.replace(/^http:/i, "https:"));
    }
  }, []);

  if (!insecureUrl) return null;

  return (
    <div
      role="alert"
      className="bg-red-900 text-white border-b-2 border-amber-400 px-4 py-2.5 text-xs font-sans z-50"
    >
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <svg
            className="w-4 h-4 text-amber-300 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
          <p className="leading-snug">
            <strong className="font-bold uppercase tracking-wide text-amber-200">
              Unencrypted Connection Detected:
            </strong>{" "}
            This page is not using HTTPS. Do not enter passwords, grades, or learner records until encrypted transport is active.
          </p>
        </div>
        <a
          href={insecureUrl}
          className="px-3 py-1 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-lg text-center shrink-0 transition-colors"
        >
          Switch to Secure HTTPS
        </a>
      </div>
    </div>
  );
}
