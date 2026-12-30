export const dynamic = "force-dynamic";

import Link from "next/link";
import { MemberCreditStatus } from "@/generated/prisma/enums";
import { SiteNav } from "@/components/site-nav";
import { MemberSubnav } from "@/components/member-subnav";
import { buyCreditPack, grantCreditPackLocalDev } from "@/app/member-actions";
import { ConfirmPurchaseDialog } from "@/components/confirm-purchase-dialog";
import { packValidityLabel } from "@/lib/credits";
import {
  getSellablePacks,
  packPurchaseSummary,
  splitPacksByCategory,
  type PackCategory,
} from "@/lib/credit-packs";
import { getCurrentMember } from "@/lib/member-auth";
import { pageMetadata } from "@/lib/page-seo";
import { getSiteCopy } from "@/lib/site-copy";
import { prisma } from "@/lib/prisma";
import { fulfillPaidCheckoutSession } from "@/lib/stripe-fulfill";
import { isLocalDevEnvironment } from "@/lib/stripe";
import { fixGluedWords } from "@/lib/french-spelling";

type Props = {
  searchParams: Promise<{
    success?: string;
    cancelled?: string;
    error?: string;
    session_id?: string;
  }>;
};

export async function generateMetadata() {
  return pageMetadata("cartes");
}

export default async function CartesPage({ searchParams }: Props) {
  const member = await getCurrentMember();
  const copy = await getSiteCopy();

  const params = await searchParams;
  let paymentJustActivated = false;
  if (member && params.session_id) {
    const result = await fulfillPaidCheckoutSession(params.session_id);
    paymentJustActivated = result.ok && result.kind === "credit_pack";
  }

  const [packs, myCards] = await Promise.all([
    getSellablePacks(),
    member
      ? prisma.memberCreditCard.findMany({
          where: { memberId: member.id },
          include: { pack: true },
          orderBy: { purchasedAt: "desc" },
        })
      : Promise.resolve([]),
  ]);

  const now = new Date();
  const isLocal = isLocalDevEnvironment();

  const { collectif, individuel, other } = splitPacksByCategory(packs);
  const packsByCategory: Record<PackCategory, typeof packs> = { collectif, individuel };

  function renderPackCards(list: typeof packs) {
    return (
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {list.map((pack) => (
          <li key={pack.id} className="brand-card flex h-full flex-col rounded-xl p-5">
            <h3 className="font-display text-lg font-medium">{pack.name}</h3>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{pack.priceEur} €</p>
            <p className="mt-2 text-sm text-[var(--muted)]">
              {pack.creditCount} crédit{pack.creditCount > 1 ? "s" : ""}
            </p>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {`Valable ${packValidityLabel(pack)} à partir de l'achat`}
            </p>
            {pack.description ? (
              <p className="mt-2 text-sm text-[var(--muted)]">{pack.description}</p>
            ) : null}
            <div className="mt-auto pt-4">
              {member ? (
                <form action={buyCreditPack}>
                  <input type="hidden" name="packId" value={pack.id} />
                  <ConfirmPurchaseDialog
                    triggerLabel={copy.pages.cartesPayLabel}
                    summary={packPurchaseSummary(pack)}
                    requireWithdrawal
                    localAction={isLocal ? grantCreditPackLocalDev : undefined}
                  />
                </form>
              ) : (
                <Link
                  href="/compte/connexion?next=/compte/cartes"
                  className="brand-btn inline-flex w-full justify-center rounded-lg px-4 py-2.5 text-sm"
                >
                  {copy.pages.cartesPayLabel}
                </Link>
              )}
            </div>          </li>
        ))}
      </ul>
    );
  }

  function renderPackSection(category: PackCategory) {
    const list = packsByCategory[category];
    return (
      <section id={`cartes-${category === "collectif" ? "collectives" : "individuelles"}`} className="mt-8 scroll-mt-24">
        <h2 className="font-display text-xl font-medium">
          {category === "collectif" ? copy.pages.cartesCollectiveTitle : copy.pages.cartesIndividualTitle}
        </h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          {category === "collectif" ? copy.pages.cartesCollectiveInfo : copy.pages.cartesIndividualInfo}
        </p>
        {list.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--muted)]">{copy.pages.cartesEmptyCategory}</p>
        ) : (
          renderPackCards(list)
        )}
        {category === "individuel" && other.length > 0 ? renderPackCards(other) : null}
      </section>
    );
  }

  return (
    <div className="page-shell">
      <SiteNav />
      <main className="mx-auto w-full max-w-3xl px-5 py-10 md:px-8">
        <h1 className="font-display text-3xl font-medium tracking-tight">{copy.pages.cartesTitle}</h1>
        <p className="mt-2 text-[var(--muted)]">{copy.pages.cartesIntro}</p>
        {member ? (
          <MemberSubnav
            labels={{
              dashboard: copy.pages.memberNavDashboard,
              cards: copy.pages.memberNavCards,
              book: copy.pages.memberNavBook,
              profile: copy.pages.memberNavProfile,
              logout: copy.pages.memberLogout,
            }}
          />
        ) : null}

        {isLocal ? (
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            Mode local : vous pouvez obtenir une carte <strong>sans paiement Stripe</strong> pour
            continuer vos tests.
          </p>
        ) : null}

        {paymentJustActivated || params.success ? (
          <p className="mt-4 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-900">
            {isLocal && !params.session_id
              ? "Carte ajoutée (bypass local)."
              : "Paiement confirmé. Votre carte de crédits est active."}
          </p>
        ) : null}
        {params.cancelled ? (
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            Paiement annulé. Aucun débit n&apos;a été effectué.
          </p>
        ) : null}
        {params.error === "stripe_config" && !isLocal ? (
          <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            Stripe n&apos;est pas configuré. Ajoutez des clés test ou utilisez le mode local.
          </p>
        ) : null}
        {params.error === "stripe" ? (
          <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            Impossible de démarrer le paiement. En local, utilisez « Obtenir sans paiement ».
          </p>
        ) : null}
        {params.error === "consent" ? (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
          >
            Pour acheter une carte, vous devez cocher les deux cases (CGV et utilisation immédiate des
            crédits).
          </p>
        ) : null}
        {params.error === "pack" ? (
          <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            Cette carte n&apos;est plus disponible.
          </p>
        ) : null}

        <section id="cartes-achetees" className="mt-8 scroll-mt-24">
          <h2 className="font-display text-xl font-medium">{copy.pages.cartesBoughtTitle}</h2>
          {!member ? (
            <Link
              href="/compte/connexion?next=/compte/cartes"
              className="brand-btn mt-3 inline-flex rounded-lg px-5 py-2.5 text-sm"
            >
              {copy.pages.cartesLoginToSee}
            </Link>
          ) : myCards.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--muted)]">{copy.pages.cartesEmptyOwned}</p>
          ) : (
            <ul className="mt-4 space-y-2">
              {myCards.map((card) => {
                const expired = card.expiresAt < now;
                const label =
                  card.status === MemberCreditStatus.exhausted || card.remainingCredits <= 0
                    ? "Épuisée"
                    : expired || card.status === MemberCreditStatus.expired
                      ? "Expirée"
                      : "Active";
                return (
                  <li
                    key={card.id}
                    className="brand-card flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-medium">{fixGluedWords(card.pack.name)}</p>
                      <p className="text-[var(--muted)]">
                        {card.remainingCredits}/{card.totalCredits} crédit
                        {card.totalCredits > 1 ? "s" : ""} ·{" "}
                        {card.source === "cancellation" ? "à utiliser avant le" : "expire le"}{" "}
                        {card.expiresAt.toLocaleDateString("fr-FR", {
                          timeZone: "Europe/Paris",
                        })}
                      </p>
                    </div>
                    <span className="rounded-md bg-[var(--beige)] px-2 py-1 text-xs font-medium">
                      {label}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {renderPackSection("collectif")}

        {renderPackSection("individuel")}
      </main>
    </div>
  );
}
