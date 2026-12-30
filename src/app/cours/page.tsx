export const dynamic = "force-dynamic";

import Link from "next/link";
import { CheckCircle2, Clock, Users, Wifi, MapPin, Star } from "lucide-react";
import { SiteNav } from "@/components/site-nav";
import { withImageCacheBust } from "@/lib/landing-content";
import { pageMetadata } from "@/lib/page-seo";
import { getSiteCopy } from "@/lib/site-copy";
import { prisma } from "@/lib/prisma";

export async function generateMetadata() {
  return pageMetadata("cours");
}

function parseBenefits(raw: string): string[] {
  return raw
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

export default async function CoursPage() {
  const copy = await getSiteCopy();
  const courses = await prisma.course.findMany({
    where: { isActive: true, isWorkshop: false },
    orderBy: { createdAt: "asc" },
  });

  const individual = courses.filter((c) => c.type === "individuel");
  const collective = courses.filter((c) => c.type === "collectif");

  return (
    <div className="page-shell">
      <SiteNav />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-6 py-10">

        <section className="brand-card rounded-2xl p-8 text-center">
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl" style={{ color: "var(--brand)" }}>
            {copy.pages.coursTitle}
          </h1>
          <p className="mx-auto mt-3 max-w-2xl opacity-90">{copy.pages.coursIntro}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/reserver-une-seance" className="brand-btn rounded-lg px-5 py-2.5">
              {copy.pages.coursBookLabel}
            </Link>
            <Link href="/tarifs" className="brand-btn-secondary rounded-lg px-5 py-2.5">
              {copy.pages.coursTarifsLabel}
            </Link>
          </div>
        </section>

        {collective.length > 0 && (
          <section>
            <h2 className="mb-5 flex items-center gap-2 text-2xl font-semibold" style={{ color: "var(--brand)" }}>
              <Users className="h-6 w-6" />
              {copy.pages.coursCollectiveTitle}
            </h2>
            <div className="grid gap-6 md:grid-cols-2">
              {collective.map((course) => (
                <div key={course.id} className="h-full">
                  <CourseCard course={course} copy={copy.pages} />
                </div>
              ))}
            </div>
          </section>
        )}

        {individual.length > 0 && (
          <section>
            <h2 className="mb-5 flex items-center gap-2 text-2xl font-semibold" style={{ color: "var(--brand)" }}>
              <Star className="h-6 w-6" />
              {copy.pages.coursIndividualTitle}
            </h2>
            <div className="grid gap-6 md:grid-cols-2">
              {individual.map((course) => (
                <div key={course.id} className="h-full">
                  <CourseCard course={course} copy={copy.pages} />
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="brand-card rounded-2xl p-8 text-center">
          <h2 className="text-2xl font-semibold" style={{ color: "var(--brand)" }}>
            {copy.pages.coursCtaTitle}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm opacity-90">{copy.pages.coursCtaText}</p>
          <Link href="/reserver-une-seance" className="brand-btn mt-5 inline-block rounded-lg px-5 py-2.5">
            {copy.pages.coursCtaLabel}
          </Link>
        </section>

      </main>
    </div>
  );
}

function CourseCard({
  course,
  copy,
}: {
  course: { title: string; description: string; benefits: string; coverImage: string; location: string; durationMin: number; priceEur: number; capacity: number; updatedAt: Date };
  copy: Record<string, string>;
}) {
  const benefits = parseBenefits(course.benefits);

  return (
    <article className="brand-card flex h-full flex-col overflow-hidden rounded-2xl">
      {course.coverImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={withImageCacheBust(course.coverImage, course.updatedAt.toISOString())}
          alt={course.title}
          className="h-48 w-full object-cover"
          loading="lazy"
        />
      )}
      <div className="flex flex-1 flex-col p-6">
        <h3 className="text-lg font-semibold">{course.title}</h3>
        {course.description.trim() ? (
          <p className="mt-2 text-sm opacity-80">{course.description}</p>
        ) : null}

        {/* Méta */}
        <div className="mt-4 flex flex-wrap gap-3 text-xs opacity-70">
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {course.durationMin} min
          </span>
          <span className="flex items-center gap-1">
            {course.location === "en_ligne" ? (
              <><Wifi className="h-3.5 w-3.5" /> {copy.coursOnlineLabel}</>
            ) : (
              <><MapPin className="h-3.5 w-3.5" /> {copy.coursPresentielLabel}</>
            )}
          </span>
          <span className="flex items-center gap-1">
            <Users className="h-3.5 w-3.5" />
            {course.capacity === 1 ? copy.coursIndividualCapacity : `Jusqu'à ${course.capacity} personnes`}
          </span>
        </div>

        {/* Bienfaits */}
        {benefits.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide opacity-50">{copy.coursBenefitsLabel}</p>
            <ul className="space-y-1.5">
              {benefits.map((b) => (
                <li key={b} className="flex items-start gap-2 text-sm">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "var(--brand)" }} />
                  <span className="opacity-90">{b}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Prix + CTA */}
        <div className="mt-auto flex items-center justify-between pt-5">
          <span className="text-lg font-semibold" style={{ color: "var(--brand)" }}>
            {course.priceEur} €<span className="text-sm font-normal opacity-60"> {copy.coursPerSession}</span>
          </span>
          <Link href="/reserver-une-seance" className="brand-btn brand-btn-sm rounded-lg px-4 py-2 text-sm">
            {copy.coursBookCardLabel}
          </Link>
        </div>
      </div>
    </article>
  );
}
