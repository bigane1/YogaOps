import Link from "next/link";
import {
  COLLECTIVE_CANCEL_HOURS,
  INDIVIDUAL_CANCEL_HOURS,
  UNIT_CREDIT_VALIDITY_MONTHS,
} from "@/lib/booking-policy";
import { packValidityLabel } from "@/lib/credits";
import { formatDurationFr, formatPriceEur, type Offers } from "@/lib/offers";
import { RESERVER_BOOKING_GROUPS } from "@/lib/reserver-config";

type Pack = {
  id: string;
  name: string;
  creditCount: number;
  priceEur: number;
  validityDays: number;
  validityMonths: number;
  eligibility: string;
};

type Props = {
  offers: Offers;
  packs: Pack[];
  discoveryPriceEur: number;
  /** Version réduite (bloc d'information sur la page Réserver). */
  compact?: boolean;
};

const PACK_GROUPS = [
  { eligibility: "collectif", title: "Cours collectifs (mardi et vendredi)" },
  { eligibility: "individuel", title: "Cours individuels" },
  { eligibility: "both", title: "Tous les cours" },
] as const;

function unitLine(offer: Offers[keyof Offers]): string {
  const course = offer.course;
  if (!course) return offer.schedule;
  const location = course.location === "presentiel" ? "Présentiel" : "En ligne";
  const price = formatPriceEur(course.priceEur);
  if (offer.group === "individual") {
    return `${formatDurationFr(course.durationMin)} · ${location} · ${offer.schedule} : ${price}`;
  }
  return `${offer.schedule} · ${formatDurationFr(course.durationMin)} · ${location} · ${course.capacity} places maximum : ${price}`;
}

/**
 * Contenu de la page Tarifs, réutilisé en version réduite sur la page Réserver.
 * Les prix, durées, places et horaires des cours viennent de la source unique (src/lib/offers.ts),
 * les cartes de crédits viennent de la base ; les règles d'annulation viennent de booking-policy.ts.
 */
export function TarifsContent({ offers, packs, discoveryPriceEur, compact = false }: Props) {
  const H2 = compact ? "h3" : "h2";
  const H3 = compact ? "h4" : "h3";
  const text = compact ? "text-sm" : "text-base";
  const h2Class = compact
    ? "text-base font-medium"
    : "text-xl font-medium";
  const sectionGap = compact ? "mt-5" : "mt-10";

  return (
    <div className={`${text} text-[var(--foreground)]`}>
      <p className="max-w-2xl text-[var(--muted)]">
        Séance à l&apos;unité ou carte de crédits. 1 crédit = 1 séance. Chaque carte a sa durée de
        validité.
      </p>

      <section className={sectionGap}>
        <H2 className={h2Class} style={{ color: "var(--brand)" }}>
          Séance à l&apos;unité
        </H2>
        <div className="mt-3 space-y-3">
          {RESERVER_BOOKING_GROUPS.map((group) => {
            const offer = offers[group];
            return (
              <div key={group}>
                <p className="font-semibold">{offer.course?.title ?? offer.title}</p>
                <p className="text-[var(--muted)]">{unitLine(offer)}</p>
                {group === "individual" ? (
                  <p className="text-[var(--muted)]">
                    Séance découverte (première séance individuelle uniquement) :{" "}
                    {formatPriceEur(discoveryPriceEur)}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      <section className={sectionGap}>
        <H2 className={h2Class} style={{ color: "var(--brand)" }}>
          Cartes de crédits
        </H2>
        <p className="mt-1 text-[var(--muted)]">
          Paiement unique par carte bancaire. Connectez-vous pour acheter.
        </p>
        <div className="mt-3 space-y-4">
          {PACK_GROUPS.map((group) => {
            const groupPacks = packs
              .filter((pack) => pack.eligibility === group.eligibility)
              .sort((a, b) => a.creditCount - b.creditCount);
            if (groupPacks.length === 0) return null;
            return (
              <div key={group.eligibility}>
                <H3 className="font-semibold">{group.title}</H3>
                <ul className="mt-1 space-y-0.5 text-[var(--muted)]">
                  {groupPacks.map((pack) => (
                    <li key={pack.id}>
                      {pack.name} : {formatPriceEur(pack.priceEur)}, {pack.creditCount} crédit
                      {pack.creditCount > 1 ? "s" : ""}, valable {packValidityLabel(pack)} (
                      {formatPriceEur(pack.priceEur / pack.creditCount)} la séance)
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
        {packs.length === 0 ? (
          <p className="mt-2 text-[var(--muted)]">Aucune carte disponible pour le moment.</p>
        ) : null}
        <p className="mt-3 text-[var(--muted)]">
          Les cartes de cours collectifs sont valables sur tous les cours collectifs (mardi et
          vendredi). Les cartes de cours individuels sont valables uniquement pour les cours
          individuels.
        </p>
        {!compact ? (
          <Link
            href="/compte/cartes"
            className="brand-btn mt-4 inline-flex rounded-lg px-5 py-2.5 text-sm"
          >
            Acheter une carte
          </Link>
        ) : null}
      </section>

      <section className={sectionGap}>
        <H2 className={h2Class} style={{ color: "var(--brand)" }}>
          Paiement
        </H2>
        <p className="mt-1 text-[var(--muted)]">
          Le paiement se fait en ligne par carte bancaire (Stripe), au moment de la réservation
          d&apos;une séance ou de l&apos;achat d&apos;une carte de crédits.
        </p>
      </section>

      <section className={sectionGap}>
        <H2 className={h2Class} style={{ color: "var(--brand)" }}>
          Cartes de crédits
        </H2>
        <p className="mt-1 text-[var(--muted)]">1 crédit = 1 séance.</p>
        <p className="text-[var(--muted)]">
          Chaque carte est personnelle et valable pendant la durée indiquée (1, 3 ou 6 mois à
          partir de la date d&apos;achat). Les crédits non utilisés à la fin de la validité sont
          perdus.
        </p>
      </section>

      <section className={sectionGap}>
        <H2 className={h2Class} style={{ color: "var(--brand)" }}>
          Annulation
        </H2>
        <div className="mt-1 space-y-2 text-[var(--muted)]">
          <p>
            <strong className="text-[var(--foreground)]">Cours collectifs :</strong> annulation
            possible depuis « Mon compte » jusqu&apos;à {COLLECTIVE_CANCEL_HOURS} h avant le cours.
            Passé ce délai, l&apos;annulation n&apos;est plus possible et la séance est due.
          </p>
          <p>
            <strong className="text-[var(--foreground)]">Cours individuels :</strong> annulation ou
            report possible jusqu&apos;à {INDIVIDUAL_CANCEL_HOURS} h avant la séance. Passé ce
            délai, l&apos;annulation n&apos;est plus possible et la séance est due.
          </p>
          <p>Si vous annulez dans les délais :</p>
          <ul className="list-disc space-y-0.5 pl-5">
            <li>Séance payée avec un crédit : le crédit est recrédité automatiquement.</li>
            <li>
              Séance payée à l&apos;unité : la séance est recréditée automatiquement sous forme
              d&apos;un crédit, valable {UNIT_CREDIT_VALIDITY_MONTHS} mois, utilisable sur un
              autre cours du même type.
            </li>
          </ul>
          <p>
            Si j&apos;annule un cours, votre séance est recréditée ou reportée à une autre date, ou
            remboursée en totalité si aucun report ne convient.
          </p>
        </div>
      </section>

      <p className={`${sectionGap} text-[var(--muted)]`}>
        Prix en euros TTC. TVA non applicable, article 293 B du CGI. Voir les{" "}
        <Link href="/cgv" className="underline underline-offset-2">
          CGV
        </Link>{" "}
        pour le détail.
      </p>
    </div>
  );
}
