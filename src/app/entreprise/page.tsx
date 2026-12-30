export const dynamic = "force-dynamic";

import Link from "next/link";
import { SiteNav } from "@/components/site-nav";
import { getLandingContent, withImageCacheBust } from "@/lib/landing-content";
import { pageMetadata } from "@/lib/page-seo";
import { getSiteCopy } from "@/lib/site-copy";

export async function generateMetadata() {
  return pageMetadata("entreprise");
}

export default async function EntreprisesPage() {
  const landing = await getLandingContent();
  const copy = await getSiteCopy();
  const enterpriseImageSrc = withImageCacheBust(
    landing.chairYogaImageUrl,
    landing.updatedAt ?? "",
  );

  const serviceSchema = {
    "@context": "https://schema.org",
    "@type": "Service",
    serviceType: "Yoga en entreprise",
    provider: { "@type": "Organization", name: "YogaOps" },
    areaServed: "France",
    description: landing.entreprisesHeroText,
  };

  return (
    <div className="page-shell">
      <SiteNav />
      <main className="home-flow">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }}
        />

        <section className="section-block">
          <div className="mx-auto grid w-full max-w-5xl items-center gap-10 px-5 md:grid-cols-2 md:px-8">
          <div>
            <h1 className="section-title">{landing.entreprisesHeroTitle}</h1>
            <p className="section-subtitle mt-4">{landing.entreprisesHeroText}</p>
            <Link href="/contact#contact-form" className="brand-btn mt-8 inline-flex rounded-lg px-5 py-2.5">
              {landing.entreprisesCtaLabel}
            </Link>
          </div>
          <div className="hero-banner aspect-[4/3] min-h-[16rem] w-full">
            {enterpriseImageSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={enterpriseImageSrc}
                src={enterpriseImageSrc}
                alt={copy.alts.entreprise}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            ) : (
              <div className="flex h-full min-h-[16rem] items-center justify-center px-6 text-center text-sm text-[var(--muted)]">
                Image modifiable dans le backoffice (bloc « Page Entreprises »).
              </div>
            )}
          </div>
          </div>
        </section>

        <section className="section-block">
          <div className="mx-auto w-full max-w-5xl px-5 md:px-8">
          <h2 className="font-display text-xl font-medium">{landing.entreprisesWhyTitle}</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {landing.entreprisesWhyItems.map((item) => (
              <li
                key={item}
                className="brand-card-soft rounded-xl px-4 py-3 text-sm text-[var(--muted)]"
              >
                {item}
              </li>
            ))}
          </ul>
          </div>
        </section>

        <section className="section-block">
          <div className="mx-auto w-full max-w-5xl px-5 md:px-8">
          <h2 className="font-display text-xl font-medium">{landing.entreprisesHowTitle}</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {landing.entreprisesHowItems.map((item) => (
              <li
                key={item}
                className="brand-card-soft rounded-xl px-4 py-3 text-sm text-[var(--muted)]"
              >
                {item}
              </li>
            ))}
          </ul>
          <Link
            href="/contact#contact-form"
            className="brand-btn mt-8 inline-flex rounded-lg px-5 py-2.5"
          >
            {landing.entreprisesCtaLabel}
          </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
