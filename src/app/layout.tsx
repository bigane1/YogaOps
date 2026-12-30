import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import { PageEnter } from "@/components/page-enter";
import { SiteFooter } from "@/components/site-footer";
import { SiteNavLabelsProvider } from "@/components/site-nav-labels";
import { getSiteCopy } from "@/lib/site-copy";
import { SmoothScrollProvider } from "@/components/smooth-scroll-provider";
import { scrollRevealBootScript } from "@/lib/scroll-reveal-memory";
import "./globals.css";

const dmSans = localFont({
  src: "./fonts/dm-sans-latin.woff2",
  variable: "--font-body",
  weight: "400 600",
  display: "swap",
});

const fraunces = localFont({
  src: "./fonts/fraunces-latin.woff2",
  variable: "--font-display",
  weight: "400 600",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://yogaops.fr"),
  title: "YogaOps - Yoga doux pour femmes actives du digital",
  description:
    "Cours de yoga simples et accessibles pour ralentir, relâcher la charge mentale et retrouver un espace pour respirer.",
  icons: {
    icon: [
      { url: "/icon", sizes: "32x32", type: "image/png" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-icon", sizes: "180x180", type: "image/png" }],
    shortcut: "/icon",
  },
  openGraph: {
    title: "YogaOps - Yoga doux pour femmes actives du digital",
    description:
      "Des séances douces et réalistes pour les femmes du digital et de la tech.",
    type: "website",
    locale: "fr_FR",
    url: "/accueil",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "YogaOps - Yoga doux pour femmes actives du digital",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "YogaOps - Yoga doux pour femmes actives du digital",
    description:
      "Des séances douces et réalistes pour les femmes du digital et de la tech.",
    images: ["/opengraph-image"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#faf8f5",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const copy = await getSiteCopy();
  return (
    <html
      lang="fr"
      className={`${dmSans.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Script id="scroll-reveal-boot" strategy="beforeInteractive">
          {scrollRevealBootScript}
        </Script>
        <PageEnter />
        <SiteNavLabelsProvider labels={copy.nav}>
          <SmoothScrollProvider>
            <div className="flex-1">{children}</div>
            <SiteFooter />
          </SmoothScrollProvider>
        </SiteNavLabelsProvider>
      </body>
    </html>
  );
}
