import type { ReactNode } from "react";
import Link from "next/link";
import {
  COLLECTIVE_CANCEL_HOURS,
  INDIVIDUAL_CANCEL_HOURS,
  UNIT_CREDIT_VALIDITY_MONTHS,
  WITHDRAWAL_DAYS,
} from "@/lib/booking-policy";
import { packValidityLabel } from "@/lib/credits";
import { formatDurationFr, formatPriceEur, type Offers } from "@/lib/offers";
import { RESERVER_BOOKING_GROUPS } from "@/lib/reserver-config";
import { RichText } from "@/lib/rich-text";
import { fillTemplate, type SiteCopy } from "@/lib/site-copy-defaults";

type Pack = {
  id: string;
  name: string;
  creditCount: number;
  priceEur: number;
  validityDays: number;
  validityMonths: number;
  eligibility: string;
  description?: string;
};

type Props = {
  offers: Offers;
  packs: Pack[];
  discoveryPriceEur: number;
  copy: SiteCopy["tarifs"];
  email: string;
  /** Version réduite (bloc d'information sur la page Réserver). */
  compact?: boolean;
};

function TarifsBlock({ children }: { onceKey: string; compact: boolean; children: ReactNode }) {
  return children;
}

function packGroups(copy: SiteCopy["tarifs"]) {
  return [
    { eligibility: "collectif", title: copy.packsCollectiveTitle },
    { eligibility: "individuel", title: copy.packsIndividualTitle },
    { eligibility: "both", title: copy.packsAllTitle },
  ] as const;
}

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

export function TarifsContent({
  offers,
  packs,
  discoveryPriceEur,
  copy,
  email,
  compact = false,
}: Props) {
  const H2 = compact ? "h3" : "h2";
  const H3 = compact ? "h4" : "h3";
  const text = compact ? "text-sm" : "text-base";
  const h2Class = compact ? "text-base font-medium" : "text-2xl font-medium";
  const h3Class = compact ? "font-semibold" : "text-lg font-medium";
  const sectionGap = compact ? "mt-5" : "mt-10";
  const values = {
    discoveryPrice: formatPriceEur(discoveryPriceEur),
    collectiveCancelHours: COLLECTIVE_CANCEL_HOURS,
    individualCancelHours: INDIVIDUAL_CANCEL_HOURS,
    unitCreditMonths: UNIT_CREDIT_VALIDITY_MONTHS,
    withdrawalDays: WITHDRAWAL_DAYS,
    email,
  };
  const sectionOrder = (copy.sectionOrder || "prices,cancel,withdrawal")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  const pricesSection = (
      <TarifsBlock onceKey="tarifs-seances" compact={compact}>
        <section className={compact ? "" : "mt-2"}>
          <H2 className={h2Class} style={{ color: "var(--brand)" }}>
            {copy.sectionTitle}
          </H2>
          <RichText content={copy.intro} className="mt-1 max-w-2xl text-[var(--muted)]" />

          <div className="mt-5">
            <H3 className={h3Class}>{copy.unitTitle}</H3>
            <div className="mt-2 space-y-3">
              {RESERVER_BOOKING_GROUPS.map((group) => {
                const offer = offers[group];
                return (
                  <div key={group}>
                    <p className="font-semibold">{offer.course?.title ?? offer.title}</p>
                    <p className="text-[var(--muted)]">{unitLine(offer)}</p>
                    {group === "individual" ? (
                      <p className="text-[var(--muted)]">{fillTemplate(copy.discoveryLabel, values)}</p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6">
            <H3 className={h3Class}>{copy.packsTitle}</H3>
            <div className="mt-2 space-y-4">
              {packGroups(copy).map((group) => {
                const groupPacks = packs
                  .filter((pack) => pack.eligibility === group.eligibility)
                  .sort((a, b) => a.creditCount - b.creditCount);
                if (groupPacks.length === 0) return null;
                return (
                  <div key={group.eligibility}>
                    <p className="font-semibold">{group.title}</p>
                    <ul className="mt-1 space-y-0.5 text-[var(--muted)]">
                      {groupPacks.map((pack) => (
                        <li key={pack.id}>
                          {pack.name} : {formatPriceEur(pack.priceEur)}, {pack.creditCount} crédit
                          {pack.creditCount > 1 ? "s" : ""}, valable {packValidityLabel(pack)} (
                          {formatPriceEur(pack.priceEur / pack.creditCount)} la séance)
                          {pack.description?.trim() ? ` — ${pack.description.trim()}` : ""}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
            {packs.length === 0 ? <p className="mt-2 text-[var(--muted)]">{copy.emptyPacks}</p> : null}
            <RichText content={copy.packsNote} className="mt-3 text-[var(--muted)]" />
            {!compact ? (
              <Link href="/compte/cartes" className="brand-btn mt-4 inline-flex rounded-lg px-5 py-2.5 text-sm">
                {copy.buyPackLabel}
              </Link>
            ) : null}
          </div>

          <div className="mt-6">
            <H3 className={h3Class}>{copy.paymentTitle}</H3>
            <RichText content={copy.paymentText} className="mt-1 text-[var(--muted)]" />
            <p className="mt-3 text-[var(--muted)]">
              {copy.paymentVat.includes("CGV") ? (
                <>
                  {copy.paymentVat.split("CGV")[0]}
                  <Link href="/cgv" className="underline underline-offset-2">
                    CGV
                  </Link>
                  {copy.paymentVat.split("CGV").slice(1).join("CGV")}
                </>
              ) : (
                copy.paymentVat
              )}
            </p>
          </div>
        </section>
      </TarifsBlock>
  );

  const cancelSection = (
      <TarifsBlock onceKey="tarifs-annulation" compact={compact}>
        <section id="annulation" className={`${sectionGap} scroll-mt-24`}>
          <H2 className={h2Class} style={{ color: "var(--brand)" }}>
            {copy.cancelTitle}
          </H2>
          <div className="mt-1 space-y-2 text-[var(--muted)]">
            <RichText content={fillTemplate(copy.cancelCollective, values)} />
            <RichText content={fillTemplate(copy.cancelIndividual, values)} />
            <p>{copy.cancelIntro}</p>
            <ul className="list-disc space-y-0.5 pl-5">
              <li>{copy.cancelCredit}</li>
              <li>{fillTemplate(copy.cancelUnit, values)}</li>
            </ul>
            <RichText content={copy.cancelByTeacher} />
          </div>
        </section>
      </TarifsBlock>
  );

  const withdrawalSection = (
      <TarifsBlock onceKey="tarifs-retractation" compact={compact}>
        <section id="retractation" className={`${sectionGap} scroll-mt-24`}>
          <H2 className={h2Class} style={{ color: "var(--brand)" }}>
            {copy.withdrawalTitle}
          </H2>
          <div className="mt-1 space-y-2 text-[var(--muted)]">
            <RichText content={fillTemplate(copy.withdrawalIntro, values)} />
            <RichText content={copy.withdrawalUsed} />
            <RichText content={copy.withdrawalUnit} />
            <p>
              {fillTemplate(copy.withdrawalContact, values).includes(email) ? (
                <>
                  {fillTemplate(copy.withdrawalContact, values).split(email)[0]}
                  <a href={`mailto:${email}`} className="underline underline-offset-2">
                    {email}
                  </a>
                  {fillTemplate(copy.withdrawalContact, values).split(email).slice(1).join(email)}
                </>
              ) : (
                fillTemplate(copy.withdrawalContact, values)
              )}
            </p>
          </div>
        </section>
      </TarifsBlock>
  );

  const sections: Record<string, typeof pricesSection> = {
    prices: pricesSection,
    cancel: cancelSection,
    withdrawal: withdrawalSection,
  };

  return (
    <div className={`${text} text-[var(--foreground)]`}>
      {sectionOrder.map((id) => (
        <div key={id}>{sections[id] ?? null}</div>
      ))}
    </div>
  );
}
