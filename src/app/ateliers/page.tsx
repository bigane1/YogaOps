export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { ScrollReveal } from "@/components/scroll-reveal";
import { ScrollStagger } from "@/components/scroll-stagger";
import { SiteNav } from "@/components/site-nav";
import { notifyAtelierInterest, reserveSlot } from "@/app/actions";
import { ensureSeedData, formatDateFR } from "@/lib/db";
import {
  defaultWorkshopItems,
  getLandingContent,
  parseWorkshopItems,
} from "@/lib/landing-content";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Ateliers yoga | YogaOps",
  description:
    "Ateliers autour du stress, de la charge mentale et des transitions professionnelles.",
};

type Props = {
  searchParams: Promise<{ signup?: string }>;
};

export default async function AteliersPage({ searchParams }: Props) {
  const params = await searchParams;
  const signupStatus = params.signup;
  await ensureSeedData();

  const landing = await getLandingContent();
  const workshops = parseWorkshopItems(landing.ateliersWorkshops, defaultWorkshopItems);

  const now = new Date();
  const slots = await prisma.timeSlot.findMany({
    where: {
      startsAt: { gt: now },
      course: { isActive: true, isWorkshop: true },
    },
    include: { course: true },
    orderBy: { startsAt: "asc" },
  });

  return (
    <div className="page-shell">
      <SiteNav />
      <main className="mx-auto w-full max-w-5xl px-5 py-10 md:px-8 md:py-14">
        <ScrollReveal onceKey="ateliers-intro">
          <h1 className="section-title">{landing.ateliersPageTitle}</h1>
          <p className="section-subtitle mt-3">{landing.ateliersPageIntro}</p>
        </ScrollReveal>

        <section className="section-block">
          <ScrollReveal onceKey="ateliers-titre">
            <h2 className="font-display text-xl font-medium">Ateliers</h2>
          </ScrollReveal>

          {slots.length === 0 ? (
            <ScrollStagger as="ul" onceKey="ateliers-cartes" className="mt-6 grid gap-4 sm:grid-cols-2">
              {workshops.map((workshop) => (
                <li key={workshop.title} className="offer-card">
                  <h3 className="font-medium">{workshop.title}</h3>
                  {workshop.description.trim() ? (
                    <p className="text-sm text-[var(--muted)] leading-relaxed">{workshop.description}</p>
                  ) : null}
                </li>
              ))}
            </ScrollStagger>
          ) : (
            <ScrollStagger onceKey="ateliers-creneaux" className="mt-8 grid gap-6 sm:grid-cols-2">
              {slots.map((slot) => {
                const complet = slot.available <= 0;
                return (
                  <article key={slot.id} className="offer-card">
                    <h3 className="font-display text-lg font-medium">{slot.course.title}</h3>
                    {slot.course.description.trim() ? (
                      <p className="text-sm text-[var(--muted)]">{slot.course.description}</p>
                    ) : null}
                    <div className="space-y-1 text-sm text-[var(--muted)]">
                      <p>{formatDateFR(slot.startsAt)}</p>
                      <p>{slot.course.durationMin} min</p>
                      <p>
                        {slot.course.location === "en_ligne" ? "En ligne" : "Présentiel"}
                      </p>
                      <p className="font-medium text-[var(--foreground)]">
                        {slot.course.priceEur} EUR
                      </p>
                    </div>
                    {complet ? (
                      <p className="text-sm text-red-700">Complet</p>
                    ) : (
                      <form action={reserveSlot} className="mt-2 grid gap-2">
                        <input type="hidden" name="slotId" value={slot.id} />
                        <input type="hidden" name="paymentMethod" value="stripe" />
                        <input
                          name="customerName"
                          required
                          placeholder="Votre nom"
                          className="brand-field px-3 py-2 text-sm"
                        />
                        <input
                          name="customerEmail"
                          type="email"
                          required
                          placeholder="Votre email"
                          className="brand-field px-3 py-2 text-sm"
                        />
                        <button
                          type="submit"
                          className="brand-btn brand-btn-sm w-fit rounded-lg px-4 py-2"
                        >
                          S&apos;inscrire
                        </button>
                      </form>
                    )}
                  </article>
                );
              })}
            </ScrollStagger>
          )}

          <p className="mt-8 max-w-2xl text-[var(--muted)] leading-relaxed">
            {landing.ateliersAnnounceText}
          </p>

          <ScrollReveal onceKey="ateliers-inscription">
          <div id="atelier-signup" className="brand-card mt-6 max-w-md rounded-2xl p-6">
            <h3 className="font-display text-lg font-medium">{landing.ateliersSignupTitle}</h3>
            {signupStatus === "ok" ? (
              <p className="brand-alert mt-4 rounded-lg p-3 text-sm">
                Merci, vous serez informée en priorité des prochaines dates.
              </p>
            ) : null}
            {signupStatus === "error" ? (
              <p className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                Merci de remplir votre prénom et votre email.
              </p>
            ) : null}
            <form action={notifyAtelierInterest} className="mt-4 grid gap-3">
              <div className="hidden" aria-hidden="true">
                <input name="website" tabIndex={-1} autoComplete="off" className="brand-field px-3 py-2 text-sm" />
              </div>
              <input
                name="firstName"
                required
                placeholder="Votre prénom"
                className="brand-field px-3 py-2 text-sm"
              />
              <input
                name="email"
                type="email"
                required
                placeholder="Votre email"
                className="brand-field px-3 py-2 text-sm"
              />
              <button type="submit" className="brand-btn brand-btn-sm w-fit rounded-lg px-4 py-2">
                {landing.ateliersSignupButtonLabel}
              </button>
            </form>
            <p className="mt-5 text-sm leading-relaxed text-[var(--muted)]">
              Un atelier est un rendez-vous unique, avec sa date et son tarif. Les cartes de crédits
              ne s&apos;appliquent pas aux ateliers.
            </p>
          </div>
          </ScrollReveal>
        </section>
      </main>
    </div>
  );
}
