import type { ReactNode } from "react";
import Link from "next/link";
import { sendContactMessage } from "@/app/actions";
import { ContactFormStartedAt } from "@/components/contact-form-started-at";
import { OfferCard, SectionLabel } from "@/components/site-ui";
import { ScrollReveal } from "@/components/scroll-reveal";
import { ScrollStagger } from "@/components/scroll-stagger";
import { stripContactLabel } from "@/lib/contact-links";
import type { HomepageSectionId } from "@/lib/homepage-sections-config";
import type { LandingContent } from "@/lib/landing-content";
import type { Offers } from "@/lib/offers";
import { getSiteCopy } from "@/lib/site-copy";

export type HomepageSectionsProps = {
  landing: LandingContent;
  contactStatus?: string;
  heroBannerSrc: string;
  collectiveOfferSrc: string;
  techWomenOfferSrc: string;
  individualOfferSrc: string;
  bioParagraphs: string[];
  contactEmail: string;
  /** Les trois cours proposés (source unique, voir src/lib/offers.ts). */
  offers?: Offers;
  /** Apparition bloc par bloc : uniquement sur l'accueil. */
  reveal?: boolean;
};

function RevealBlock({
  reveal,
  onceKey,
  className,
  children,
}: {
  reveal: boolean;
  onceKey: string;
  className?: string;
  children: ReactNode;
}) {
  if (!reveal) return <div className={className}>{children}</div>;
  return (
    <ScrollReveal onceKey={onceKey} className={className}>
      {children}
    </ScrollReveal>
  );
}

export async function HomepageSection({
  id,
  props,
}: {
  id: HomepageSectionId;
  props: HomepageSectionsProps;
}) {
  const {
    landing,
    contactStatus,
    heroBannerSrc,
    collectiveOfferSrc,
    techWomenOfferSrc,
    individualOfferSrc,
    bioParagraphs,
    contactEmail,
    offers,
    reveal = false,
  } = props;
  const copy = await getSiteCopy();

  switch (id) {
    case "hero":
      return (
        <section id="accueil" className="section-block">
          <RevealBlock reveal={reveal} onceKey="hero" className="mx-auto w-full max-w-5xl px-5 md:px-8">
            <div className="grid w-full items-center gap-10 md:grid-cols-2">
              <div className="order-2 md:order-1">
                <SectionLabel>{copy.pages.heroLabel}</SectionLabel>
                <h1 className="section-title mt-3">{landing.heroTitle}</h1>
                <p className="font-display mt-4 text-xl font-medium leading-snug text-[var(--foreground)] md:text-2xl">
                  {landing.heroSubtitle}
                </p>
                <p className="section-subtitle mt-4">{landing.heroIntro}</p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Link href="/reserver-une-seance" className="brand-btn inline-flex rounded-lg px-5 py-2.5">
                    {landing.finalCtaButtonLabel}
                  </Link>
                  {landing.firstSessionOffer ? (
                    <span className="flex flex-col text-sm font-medium text-[var(--terracotta)]">
                      {landing.firstSessionOffer
                        .split("\n")
                        .map((line) => line.trim())
                        .filter(Boolean)
                        .map((line) => (
                          <span key={line}>{line}</span>
                        ))}
                    </span>
                  ) : null}
                </div>
              </div>
              <div className="order-1 md:order-2">
                <div className="hero-banner aspect-[4/5] md:aspect-[3/4]">
                  {heroBannerSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={heroBannerSrc}
                      src={heroBannerSrc}
                      alt={copy.alts.hero}
                      className="h-full w-full object-cover"
                      loading="eager"
                    />
                  ) : null}
                </div>
              </div>
            </div>
          </RevealBlock>
        </section>
      );

    case "femmes-tech":
      return (
        <section id="cours-vendredi" className="section-block bg-[var(--beige)]">
          <RevealBlock reveal={reveal} onceKey="femmes-tech" className="mx-auto w-full max-w-3xl px-5 md:px-8">
            <SectionLabel>{landing.techWomenLabel}</SectionLabel>
            <h2 className="section-title mt-3">{landing.techWomenTitle}</h2>
            <div className="mt-6 space-y-4 text-[var(--muted)] leading-relaxed">
              {landing.techWomenParagraphs.map((paragraph) => (
                <p key={paragraph.slice(0, 40)}>{paragraph}</p>
              ))}
            </div>
            <Link
              href="/reserver-une-seance?type=techWomen#creneaux"
              className="brand-btn mt-8 inline-flex rounded-lg px-5 py-2.5"
            >
              {landing.techWomenCtaLabel}
            </Link>
          </RevealBlock>
        </section>
      );

    case "offres":
      if (!offers) return null;
      return (
        <section id="offres" className="section-block">
          <div className="mx-auto w-full max-w-7xl px-5 md:px-8">
            <RevealBlock reveal={reveal} onceKey="offres">
            <div className="mx-auto max-w-3xl text-center">
              <h2 className="section-title">{landing.formatTitle}</h2>
              {landing.formatText ? (
                <p className="section-subtitle mx-auto mt-3">{landing.formatText}</p>
              ) : null}
            </div>
            </RevealBlock>
            {reveal ? (
            <ScrollStagger onceKey="offres-cartes" className="mt-10 grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3" staggerMs={100}>
              {/* Même source que la page Réserver : voir src/lib/offers.ts */}
              <OfferCard
                title={offers.collective.courseName}
                audience={offers.collective.audience}
                description={offers.collective.description}
                imageUrl={collectiveOfferSrc}
                imageAlt={copy.alts.collective}
                meta={offers.collective.meta}
                href={offers.collective.href}
              />
              <OfferCard
                title={offers.techWomen.courseName}
                audience={offers.techWomen.audience}
                description={offers.techWomen.description}
                imageUrl={techWomenOfferSrc}
                imageAlt={copy.alts.techWomen}
                meta={offers.techWomen.meta}
                href={offers.techWomen.href}
              />
              <OfferCard
                title={offers.individual.courseName}
                audience={offers.individual.audience}
                description={offers.individual.description}
                imageUrl={individualOfferSrc}
                imageAlt={copy.alts.individual}
                meta={offers.individual.meta}
                href={offers.individual.href}
                external={offers.individual.external}
              />
            </ScrollStagger>
            ) : (
            <div className="mt-10 grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3">
              <OfferCard
                title={offers.collective.courseName}
                audience={offers.collective.audience}
                description={offers.collective.description}
                imageUrl={collectiveOfferSrc}
                imageAlt={copy.alts.collective}
                meta={offers.collective.meta}
                href={offers.collective.href}
              />
              <OfferCard
                title={offers.techWomen.courseName}
                audience={offers.techWomen.audience}
                description={offers.techWomen.description}
                imageUrl={techWomenOfferSrc}
                imageAlt={copy.alts.techWomen}
                meta={offers.techWomen.meta}
                href={offers.techWomen.href}
              />
              <OfferCard
                title={offers.individual.courseName}
                audience={offers.individual.audience}
                description={offers.individual.description}
                imageUrl={individualOfferSrc}
                imageAlt={copy.alts.individual}
                meta={offers.individual.meta}
                href={offers.individual.href}
                external={offers.individual.external}
              />
            </div>
            )}
          </div>
        </section>
      );

    case "pourquoi":
      return (
        <section id="pourquoi" className="section-block">
          <RevealBlock reveal={reveal} onceKey="pourquoi" className="mx-auto w-full max-w-3xl px-5 md:px-8">
            <SectionLabel>{copy.pages.whyLabel}</SectionLabel>
            <h2 className="section-title mt-3">{landing.whyTitle}</h2>
            <div className="mt-6 space-y-4 text-[var(--muted)] leading-relaxed">
              {landing.whyParagraphs.map((paragraph) => (
                <p key={paragraph.slice(0, 40)}>{paragraph}</p>
              ))}
            </div>
          </RevealBlock>
        </section>
      );

    case "benefices":
      return (
        <section id="benefices" className="section-block bg-[var(--beige)]">
          <RevealBlock reveal={reveal} onceKey="benefices" className="mx-auto w-full max-w-5xl px-5 md:px-8">
            <SectionLabel>{copy.pages.benefitsLabel}</SectionLabel>
            <h2 className="section-title mt-3">
              {landing.practicalInfoTitle.replaceAll("—", " ").replaceAll("–", " ").replace(/ {2,}/g, " ").trim()}
            </h2>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {landing.practicalInfoItems.map((item) => (
                <li
                  key={item}
                  className="rounded-xl border border-[var(--border-soft)] bg-white/60 px-4 py-3 text-[var(--foreground)]"
                >
                  {item.replaceAll("—", " ").replaceAll("–", " ").replace(/ {2,}/g, " ").trim()}
                </li>
              ))}
            </ul>
          </RevealBlock>
        </section>
      );

    case "cta":
      return (
        <section className="section-block bg-[var(--sage)]/30">
          <RevealBlock reveal={reveal} onceKey="cta" className="mx-auto w-full max-w-3xl px-5 text-center md:px-8">
            <h2 className="font-display text-2xl font-medium md:text-3xl">{landing.finalCtaTitle}</h2>
            <div className="mt-6 flex flex-col items-center gap-3">
              <Link href="/reserver-une-seance" className="brand-btn inline-flex rounded-lg px-6 py-3">
                {landing.finalCtaButtonLabel}
              </Link>
              <p className="text-sm text-[var(--muted)]">{landing.finalCtaText}</p>
            </div>
          </RevealBlock>
        </section>
      );

    case "apropos":
      return (
        <section id="apropos" className="section-block bg-[var(--beige)]">
          <RevealBlock reveal={reveal} onceKey="apropos" className="mx-auto grid w-full max-w-5xl items-center gap-10 px-5 md:grid-cols-2 md:px-8">
            <div className="hero-banner aspect-square max-h-[28rem]">
              {(landing.teacherPhotoUrl || landing.heroImage2Url) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={landing.teacherPhotoUrl || landing.heroImage2Url}
                  alt={copy.alts.teacher}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              ) : null}
            </div>
            <div>
              <SectionLabel>{copy.pages.aproposLabel}</SectionLabel>
              <h1 className="section-title mt-3">{landing.teacherBioTitle}</h1>
              <div className="mt-5 space-y-4 text-[var(--muted)] leading-relaxed">
                {bioParagraphs.map((paragraph) => (
                  <p key={paragraph.slice(0, 48)}>{paragraph}</p>
                ))}
              </div>
            </div>
          </RevealBlock>
        </section>
      );

    case "temoignages":
      return (
        <section id="temoignages" className="section-block">
          <div className="mx-auto w-full max-w-5xl px-5 md:px-8">
            <RevealBlock reveal={reveal} onceKey="temoignages">
            <div className="text-center">
              <SectionLabel>{copy.pages.testimonialsLabel}</SectionLabel>
              <h2 className="section-title mt-3">{landing.socialProofTitle}</h2>
            </div>
            </RevealBlock>
            {/*
              Grille sur 6 colonnes (desktop) / 4 (tablette) / 1 (mobile) : chaque bloc occupe 2 colonnes,
              donc 3 par ligne sur desktop, 2 sur tablette, 1 sur mobile. Les blocs de la dernière ligne
              sont décalés pour rester centrés (5 témoignages = 3 + 2 centrés). Hauteur de ligne unique.
            */}
            {reveal ? (
            <ScrollStagger
              onceKey="temoignages-cartes"
              className="mt-10 grid auto-rows-fr grid-cols-1 gap-5 sm:grid-cols-4 lg:grid-cols-6"
              staggerMs={100}
            >
              {landing.socialProofItems.map((item, index, all) => {
                const count = all.length;
                const tabletStart = count % 2 === 1 && index === count - 1 ? "sm:col-start-2" : "";
                const rest = count % 3;
                let desktopStart = "";
                if (rest === 2 && index === count - 2) desktopStart = "lg:col-start-2";
                else if (rest === 2 && index === count - 1) desktopStart = "lg:col-start-4";
                else if (rest === 1 && index === count - 1) desktopStart = "lg:col-start-3";
                else if (tabletStart) desktopStart = "lg:col-start-auto";
                return (
                  <blockquote
                    key={item}
                    className={`quote-block text-sm leading-relaxed sm:col-span-2 ${tabletStart} ${desktopStart}`.trim()}
                  >
                    &ldquo;{item}&rdquo;
                  </blockquote>
                );
              })}
            </ScrollStagger>
            ) : (
            <div className="mt-10 grid auto-rows-fr grid-cols-1 gap-5 sm:grid-cols-4 lg:grid-cols-6">
              {landing.socialProofItems.map((item, index, all) => {
                const count = all.length;
                const tabletStart = count % 2 === 1 && index === count - 1 ? "sm:col-start-2" : "";
                const rest = count % 3;
                let desktopStart = "";
                if (rest === 2 && index === count - 2) desktopStart = "lg:col-start-2";
                else if (rest === 2 && index === count - 1) desktopStart = "lg:col-start-4";
                else if (rest === 1 && index === count - 1) desktopStart = "lg:col-start-3";
                else if (tabletStart) desktopStart = "lg:col-start-auto";
                return (
                  <blockquote
                    key={item}
                    className={`quote-block text-sm leading-relaxed sm:col-span-2 ${tabletStart} ${desktopStart}`.trim()}
                  >
                    &ldquo;{item}&rdquo;
                  </blockquote>
                );
              })}
            </div>
            )}
          </div>
        </section>
      );

    case "contact":
      return (
        <section id="contact" className="section-block bg-[var(--beige)]">
          <RevealBlock reveal={reveal} onceKey="contact" className="mx-auto w-full max-w-5xl px-5 md:px-8">
            <div className="text-center">
              <SectionLabel>{copy.pages.contactLabel}</SectionLabel>
              <h2 className="section-title mt-3">{copy.pages.contactTitle}</h2>
              <p className="section-subtitle mx-auto mt-3">{copy.pages.contactIntro}</p>
            </div>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <a
                href={landing.instagramUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="brand-btn-secondary rounded-lg px-5 py-2.5"
              >
                {copy.pages.socialInstagram}
              </a>
              <a
                href={landing.linkedinUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="brand-btn-secondary rounded-lg px-5 py-2.5"
              >
                {copy.pages.socialLinkedin}
              </a>
              <a
                href={landing.facebookUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="brand-btn-secondary rounded-lg px-5 py-2.5"
              >
                {copy.pages.socialFacebook}
              </a>
            </div>

            <div
              id="contact-form"
              className="mt-16 grid gap-8 md:grid-cols-2 md:items-start"
            >
              <div className="space-y-4">
                <h3 className="font-display text-lg font-medium">{copy.pages.contactFormHeading}</h3>
                <p className="text-sm">
                  <a href={`mailto:${contactEmail}`} className="underline decoration-[var(--brand)]">
                    {contactEmail}
                  </a>
                </p>
                <p className="text-sm text-[var(--muted)]">{stripContactLabel(landing.footerPhone)}</p>
                <p className="text-sm text-[var(--muted)]">{stripContactLabel(landing.footerAddress)}</p>
              </div>

              <div className="brand-card rounded-2xl p-6">
                <h3 className="font-display text-lg font-medium">{copy.pages.contactFormTitle}</h3>
                {contactStatus === "ok" ? (
                  <p className="brand-alert mt-4 rounded-lg p-3 text-sm">
                    {copy.pages.contactThanks}
                  </p>
                ) : null}
                {contactStatus === "error" ? (
                  <p className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {copy.pages.contactError}
                  </p>
                ) : null}
                <form action={sendContactMessage} className="mt-4 grid gap-3">
                  <ContactFormStartedAt />
                  <div className="hidden" aria-hidden="true">
                    <input
                      id="website"
                      name="website"
                      tabIndex={-1}
                      autoComplete="off"
                      className="brand-field px-3 py-2 text-sm"
                    />
                  </div>
                  <input
                    name="fullName"
                    required
                    placeholder={copy.pages.contactNamePlaceholder}
                    className="brand-field px-3 py-2 text-sm"
                  />
                  <input
                    name="email"
                    type="email"
                    required
                    placeholder={copy.pages.contactEmailPlaceholder}
                    className="brand-field px-3 py-2 text-sm"
                  />
                  <textarea
                    name="message"
                    required
                    rows={4}
                    placeholder={copy.pages.contactMessagePlaceholder}
                    className="brand-field px-3 py-2 text-sm"
                  />
                  <button type="submit" className="brand-btn brand-btn-sm w-fit rounded-lg px-4 py-2">
                    {copy.pages.contactSendLabel}
                  </button>
                </form>
              </div>
            </div>
          </RevealBlock>
        </section>
      );

    default:
      return null;
  }
}
