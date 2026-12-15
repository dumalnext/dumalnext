import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "./globals.css";
import TransportSecurityBanner from "@/components/TransportSecurityBanner";

export const metadata: Metadata = {
  title: "IT Support Portal | Dumalneg National High School",
  description: "School IT Helpdesk, Calendar, and Account Support Portal for Dumalneg National High School",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { url: "/dumalneg-logo.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "DNHS IT Support",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#002060",
};

export default async function ITSupportLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const nonce = (await headers()).get("x-nonce") || undefined;
  return (
    <html lang="en" className="h-full">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <meta name="theme-color" content="#002060" />
              <script
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var t = localStorage.getItem('dnhs-theme');
                  document.documentElement.classList.remove('dark'); document.documentElement.removeAttribute('data-theme'); localStorage.removeItem('dnhs-theme');
                } catch(e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-slate-100 text-slate-900 font-sans antialiased">
        <TransportSecurityBanner />
        {children}
      </body>
    </html>
  );
}
