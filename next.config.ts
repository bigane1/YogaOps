import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.pexels.com" },
      // Vercel Blob — images uploadées depuis le backoffice
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
    ],
  },
  async redirects() {
    return [
      { source: "/favicon.ico", destination: "/icon", permanent: false },
      // La racine du site pointe vers la page « Accueil ».
      { source: "/", destination: "/accueil", permanent: false },
      // Anciennes URLs : redirections permanentes pour conserver le SEO et les liens existants.
      { source: "/yoga-femmes", destination: "/accueil", permanent: true },
      { source: "/entreprises", destination: "/entreprise", permanent: true },
      { source: "/reserver", destination: "/reserver-une-seance", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        source: "/accueil",
        headers: [{ key: "Cache-Control", value: "no-store, must-revalidate" }],
      },
      {
        source: "/a-propos-de-moi",
        headers: [{ key: "Cache-Control", value: "no-store, must-revalidate" }],
      },
      {
        source: "/admin",
        headers: [{ key: "Cache-Control", value: "no-store, must-revalidate" }],
      },
      ...[
        "/cgv",
        "/cgu",
        "/mentions-legales",
        "/politique-de-confidentialite",
        "/cours",
        "/tarifs",
        "/blog",
        "/ateliers",
        "/entreprise",
        "/contact",
        "/reserver-une-seance",
      ].map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: "no-store, must-revalidate" }],
      })),
    ];
  },
};

export default nextConfig;
