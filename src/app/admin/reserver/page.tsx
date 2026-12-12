export const dynamic = "force-dynamic";

import { updateOffer } from "@/app/actions";
import { AdminPageFrame, isAdminLoggedIn } from "@/components/admin-page-frame";
import { LandingContentEditor } from "@/components/landing-content-editor";
import { ensureSeedData } from "@/lib/db";
import { getLandingContent } from "@/lib/landing-content";
import { getOffers, type Offer } from "@/lib/offers";
import { RESERVER_BOOKING_GROUPS } from "@/lib/reserver-config";

const fieldMd = "brand-field rounded-md px-3 py-2 text-sm";

const OFFER_ERRORS: Record<string, string> = {
  missing: "Le nom du cours, le public et le titre de la carte sont obligatoires.",
  values: "La durée et les places doivent être d'au moins 1, et le prix ne peut pas être négatif.",
  keyword:
    "Le nom du cours du vendredi doit contenir « vendredi » (ou le mot-clé « {keyword} » réglé plus bas) pour rester classé dans ce cours.",
  keyword_collective:
    "Le nom du cours collectif du mardi ne doit pas contenir « vendredi » (sinon il serait classé dans le cours du vendredi).",
  save: "Impossible d'enregistrer. Réessayez dans un instant.",
};

const GROUP_TITLES: Record<string, string> = {
  collective: "Cours collectif du mardi",
  techWomen: "Cours collectif du vendredi",
  individual: "Cours individuel",
};

function OfferForm({ offer, notice }: { offer: Offer; notice: { ok?: boolean; error?: string } }) {
  const course = offer.course;
  return (
    <form
      id={`offer-${offer.group}`}
      action={updateOffer}
      className="brand-card mt-6 grid scroll-mt-24 gap-3 rounded-xl p-5"
    >
      <input type="hidden" name="group" value={offer.group} />
      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
        {GROUP_TITLES[offer.group]}
      </p>
      {notice.ok ? (
        <p className="brand-badge-ok rounded-lg px-3 py-2 text-sm" role="status">
          Modification enregistrée.
        </p>
      ) : null}
      {notice.error ? (
        <p className="brand-alert rounded-lg p-3 text-sm" role="alert">
          {notice.error}
        </p>
      ) : null}
      {!course ? (
        <p className="brand-alert rounded-lg p-3 text-sm">
          Ce cours n&apos;existe plus : il sera recréé à l&apos;enregistrement.
        </p>
      ) : null}

      <label className="grid gap-1 text-sm">
        <span className="text-xs font-medium text-[var(--brand)]">Nom du cours</span>
        <input
          name="courseTitle"
          defaultValue={course?.title ?? GROUP_TITLES[offer.group]}
          className={fieldMd}
          required
        />
      </label>
      <label className="grid gap-1 text-sm">
        <span className="text-xs font-medium text-[var(--brand)]">Public</span>
        <input name="label" defaultValue={offer.label} className={fieldMd} required />
      </label>
      <label className="grid gap-1 text-sm">
        <span className="text-xs font-medium text-[var(--brand)]">Titre de la carte</span>
        <input name="cardTitle" defaultValue={offer.title} className={fieldMd} required />
      </label>
      <label className="grid gap-1 text-sm">
        <span className="text-xs font-medium text-[var(--brand)]">Description</span>
        <textarea name="description" defaultValue={offer.description} rows={3} className={fieldMd} />
      </label>
      <label className="grid gap-1 text-sm">
        <span className="text-xs font-medium text-[var(--brand)]">Horaires</span>
        <input name="schedule" defaultValue={offer.schedule} className={fieldMd} />
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="grid gap-1 text-sm">
          <span className="text-xs font-medium text-[var(--brand)]">Durée (minutes)</span>
          <input
            name="durationMin"
            type="number"
            min={1}
            defaultValue={course?.durationMin ?? (offer.group === "individual" ? 60 : 40)}
            className={fieldMd}
            required
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-xs font-medium text-[var(--brand)]">Places</span>
          <input
            name="capacity"
            type="number"
            min={1}
            defaultValue={course?.capacity ?? (offer.group === "individual" ? 1 : 4)}
            className={fieldMd}
            required
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-xs font-medium text-[var(--brand)]">Prix (€)</span>
          <input
            name="priceEur"
            type="number"
            min={0}
            step="0.01"
            defaultValue={course?.priceEur ?? (offer.group === "individual" ? 35 : 15)}
            className={fieldMd}
            required
          />
        </label>
      </div>
      <button type="submit" className="brand-btn w-fit rounded-lg px-4 py-2 text-sm">
        Enregistrer ce cours
      </button>
    </form>
  );
}

export default async function AdminReserverPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await ensureSeedData();
  const params = await searchParams;
  const isLogged = await isAdminLoggedIn();
  const landing = isLogged ? await getLandingContent() : null;
  const offers = landing ? await getOffers(landing) : null;

  const savedGroup = typeof params.offer_saved === "string" ? params.offer_saved : "";
  const errorGroup = typeof params.offer === "string" ? params.offer : "";
  const errorCode = typeof params.offer_error === "string" ? params.offer_error : "";
  const errorText = errorCode
    ? (OFFER_ERRORS[errorCode] ?? OFFER_ERRORS.save).replace(
        "{keyword}",
        landing?.reserverTechWomenMatch ?? "",
      )
    : "";

  return (
    <AdminPageFrame
      title="Réserver une séance"
      intro="Les trois cours proposés (accueil, page Réserver et Tarifs) et les jours affichés dans le calendrier."
    >
      {landing && offers ? (
        <>
          <section className="mt-8">
            <h2 className="font-display text-lg font-medium">Les trois cours proposés</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Une seule saisie : ces informations sont reprises sur l&apos;accueil, la page Réserver
              et la page Tarifs.
            </p>
            {RESERVER_BOOKING_GROUPS.map((group) => (
              <OfferForm
                key={group}
                offer={offers[group]}
                notice={{
                  ok: savedGroup === group,
                  error: errorGroup === group ? errorText : undefined,
                }}
              />
            ))}
          </section>
          <section className="brand-card mt-8 rounded-xl p-6">
            <LandingContentEditor landing={landing} page="reserver" />
          </section>
        </>
      ) : null}
    </AdminPageFrame>
  );
}
