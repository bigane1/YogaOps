import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/site-nav";

export const metadata: Metadata = {
  title: "Yoga pour femmes à Carrières-sous-Poissy (78955) | YogaOps",
  description:
    "Séances de yoga pour femmes à Carrières-sous-Poissy: en ligne, sur place, en petit groupe et en entreprise (yoga sur chaise). Première séance gratuite.",
  openGraph: {
    title: "Yoga pour femmes à Carrières-sous-Poissy (78955) | YogaOps",
    description:
      "Soulager le stress, apaiser le dos et retrouver de l'énergie avec des séances de yoga adaptées aux femmes actives.",
    type: "website",
    url: "/yoga-femme-carrieres-sous-poissy",
  },
};

export default function YogaFemmesCarrieresSousPoissyPage() {
  const localSchema = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: "YogaOps",
    areaServed: "Carrières-sous-Poissy 78955",
    url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://yogaops.fr"}/yoga-femme-carrieres-sous-poissy`,
    description:
      "Séances de yoga pour femmes à Carrières-sous-Poissy: stress, mal de dos, bien-être, yoga sur chaise en entreprise.",
  };

  return (
    <div className="page-shell">
      <SiteNav />
      <main className="mx-auto w-full max-w-5xl px-6 py-10">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(localSchema) }}
        />

        <section className="brand-card rounded-2xl p-8">
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl" style={{ color: "var(--brand)" }}>
            Yoga pour femmes à Carrières-sous-Poissy (78955)
          </h1>
          <p className="mt-3 max-w-3xl opacity-90">
            Vous cherchez des séances de yoga à Carrières-sous-Poissy pour réduire le stress,
            soulager les douleurs du dos et retrouver un vrai moment de bien-être ? YogaOps
            propose des cours adaptés aux femmes actives, en ligne et sur place.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/reserver-une-seance" className="brand-btn rounded-lg px-4 py-2">
              Réserver ma séance
            </Link>
            <Link href="/tarifs" className="brand-btn-secondary rounded-lg px-4 py-2">
              Voir les tarifs
            </Link>
          </div>
        </section>

        <section className="mt-6 grid gap-4 md:grid-cols-3">
          <article className="brand-card rounded-xl p-5">
            <h2 className="text-lg font-semibold">Stress et charge mentale</h2>
            <p className="mt-2 text-sm opacity-90">
              Exercices de respiration, mobilité douce et relaxation pour mieux gérer la pression du quotidien.
            </p>
          </article>
          <article className="brand-card rounded-xl p-5">
            <h2 className="text-lg font-semibold">Mal de dos et posture</h2>
            <p className="mt-2 text-sm opacity-90">
              Séances progressives pour relâcher les tensions du dos, de la nuque et des épaules.
            </p>
          </article>
          <article className="brand-card rounded-xl p-5">
            <h2 className="text-lg font-semibold">Entreprise et yoga sur chaise</h2>
            <p className="mt-2 text-sm opacity-90">
              Interventions en entreprise à Carrières-sous-Poissy et alentours pour prévenir la fatigue au bureau.
            </p>
          </article>
          <article className="brand-card rounded-xl p-5 md:col-span-3">
            <h2 className="text-lg font-semibold">Spécialisation stress métiers IT</h2>
            <p className="mt-2 text-sm opacity-90">
              Avec une expérience en recrutement IT, je connais bien la pression de ce secteur,
              notamment pour les femmes. Les séances sont pensées pour aider à sortir du stress,
              respirer, retrouver de la clarté et mieux affronter les difficultés du quotidien
              professionnel, tout en restant ouvertes à toutes les femmes, quel que soit leur métier.
            </p>
          </article>
        </section>
      </main>
    </div>
  );
}
