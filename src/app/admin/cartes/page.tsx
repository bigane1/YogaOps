export const dynamic = "force-dynamic";

import { cookies } from "next/headers";
import { SiteNav } from "@/components/site-nav";
import { AdminForm } from "@/components/admin-form";
import { AdminSubnav } from "@/components/admin-subnav";
import { adminLogin } from "@/app/actions";
import {
  createCreditPack,
  deleteCreditPack,
  purgeCreditPack,
  updateCreditPack,
} from "@/app/member-actions";
import { eligibilityLabel } from "@/lib/credits";
import { cleanPackText, PACK_CATEGORY_TITLES, splitPacksByCategory } from "@/lib/credit-packs";
import { prisma } from "@/lib/prisma";
import { PageCopyEditor } from "@/components/page-copy-editor";
import { getSiteCopy } from "@/lib/site-copy";

const field = "brand-field rounded-md px-3 py-2 text-sm";

export default async function AdminCartesPage() {
  const isLogged = (await cookies()).get("yogaops_admin")?.value === "1";
  if (!isLogged) {
    return (
      <div className="page-shell">
        <SiteNav />
        <main className="mx-auto w-full max-w-xl px-6 py-10">
          <h1 className="text-3xl font-semibold tracking-tight" style={{ color: "var(--brand)" }}>
            Cartes de crédits
          </h1>
          <form action={adminLogin} className="brand-card mt-6 rounded-xl p-6">
            <input
              name="pin"
              type="password"
              required
              placeholder="Code admin"
              className={`${field} w-full`}
            />
            <button type="submit" className="brand-btn brand-btn-sm mt-4 rounded-lg px-4 py-2">
              Se connecter
            </button>
          </form>
        </main>
      </div>
    );
  }

  const copy = await getSiteCopy();
  const rawPacks = await prisma.creditPack.findMany({
    where: { isSystem: false },
    include: { _count: { select: { memberCards: true } } },
    orderBy: [{ creditCount: "asc" }, { priceEur: "asc" }],
  });

  const packs = rawPacks.map(cleanPackText);
  const { collectif, individuel, other } = splitPacksByCategory(packs);
  const groups = [
    { key: "collectif", title: PACK_CATEGORY_TITLES.collectif, packs: collectif },
    { key: "individuel", title: PACK_CATEGORY_TITLES.individuel, packs: individuel },
    { key: "other", title: "Autres cartes (anciennes ou hors catégories)", packs: other },
  ].filter((group) => group.key !== "other" || group.packs.length > 0);
  return (
    <div className="page-shell">
      <SiteNav />
      <main className="mx-auto w-full max-w-4xl px-6 py-10">
        <h1 className="text-3xl font-semibold tracking-tight" style={{ color: "var(--brand)" }}>
          Cartes de crédits
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Créez les offres (ex. 4 séances, 8 séances). La validité part de la date d&apos;achat :
          indiquez-la en mois (prioritaire) ou, à défaut, en jours. Chaque réservation = 1 crédit.
        </p>
        <AdminSubnav />

        <section className="brand-card mt-8 rounded-xl p-6">
          <PageCopyEditor
            copy={copy}
            title="Textes de la page Cartes de crédits"
            previewUrl="/compte/cartes"
            seoKey="cartes"
            pageFields={[
              { key: "cartesTitle", label: "Titre de la page" },
              { key: "cartesIntro", label: "Introduction", rows: 2 },
              { key: "cartesCollectiveTitle", label: "Titre cartes collectives" },
              { key: "cartesCollectiveInfo", label: "Texte cartes collectives", rows: 2 },
              { key: "cartesIndividualTitle", label: "Titre cartes individuelles" },
              { key: "cartesIndividualInfo", label: "Texte cartes individuelles", rows: 2 },
              { key: "cartesPayLabel", label: "Bouton de paiement" },
              { key: "cartesBoughtTitle", label: "Titre cartes déjà achetées" },
              { key: "cartesLoginToSee", label: "Bouton connexion" },
              { key: "cartesEmptyOwned", label: "Texte aucune carte achetée" },
              { key: "cartesEmptyCategory", label: "Texte aucune carte disponible" },
            ]}
          />
        </section>

        <section className="brand-card mt-8 rounded-xl p-6">
          <h2 className="text-xl font-medium" style={{ color: "var(--brand)" }}>
            Nouvelle carte
          </h2>
          <AdminForm action={createCreditPack} resetOnSuccess className="mt-4 grid gap-3 sm:grid-cols-2">
            <input name="name" required placeholder="Nom (ex: Carte 5 séances)" className={field} />
            <input
              name="description"
              placeholder="Description courte (optionnel)"
              className={field}
            />
            <input
              name="creditCount"
              type="number"
              min={1}
              defaultValue={5}
              required
              placeholder="Nombre de crédits"
              className={field}
            />
            <input
              name="priceEur"
              type="number"
              min={1}
              defaultValue={55}
              required
              placeholder="Prix €"
              className={field}
            />
            <input
              name="validityMonths"
              type="number"
              min={0}
              defaultValue={3}
              placeholder="Validité (mois, 0 = utiliser les jours)"
              title="Validité en mois (0 = utiliser les jours)"
              className={field}
            />
            <input
              name="validityDays"
              type="number"
              min={1}
              defaultValue={90}
              required
              placeholder="Validité (jours)"
              title="Validité en jours (utilisée si les mois sont à 0)"
              className={field}
            />
            <select name="eligibility" className={field} defaultValue="both">
              <option value="both">Individuel et collectif</option>
              <option value="collectif">Collectif seulement</option>
              <option value="individuel">Individuel seulement</option>
              <option value="decouverte">Séance découverte</option>
            </select>
            <button type="submit" className="brand-btn brand-btn-sm w-fit rounded-lg px-4 py-2 sm:col-span-2">
              Créer la carte
            </button>
          </AdminForm>
        </section>

        {groups.length === 0 ? (
          <section className="brand-card mt-6 rounded-xl p-6">
            <p className="text-sm text-[var(--muted)]">Aucune carte pour l&apos;instant.</p>
          </section>
        ) : null}
        {groups.map((group) => (
          <section key={group.key} className="brand-card mt-6 rounded-xl p-6">
            <h2 className="text-xl font-medium" style={{ color: "var(--brand)" }}>
              {group.title}
            </h2>
            <ul className="mt-4 space-y-4">
              {group.packs.map((pack) => (
                <li key={pack.id} className="brand-list-item p-3">
                  <AdminForm action={updateCreditPack} className="grid gap-2 sm:grid-cols-3">
                    <input type="hidden" name="id" value={pack.id} />
                    <input name="name" defaultValue={pack.name} className={field} />
                    <input
                      name="description"
                      defaultValue={pack.description}
                      className={`${field} sm:col-span-2`}
                    />
                    <input
                      name="creditCount"
                      type="number"
                      defaultValue={pack.creditCount}
                      className={field}
                    />
                    <input
                      name="priceEur"
                      type="number"
                      defaultValue={pack.priceEur}
                      className={field}
                    />
                    <input
                      name="validityMonths"
                      type="number"
                      min={0}
                      defaultValue={pack.validityMonths}
                      title="Validité en mois (0 = utiliser les jours)"
                      className={field}
                    />
                    <input
                      name="validityDays"
                      type="number"
                      defaultValue={pack.validityDays}
                      title="Validité en jours (utilisée si les mois sont à 0)"
                      className={field}
                    />
                    <select name="eligibility" defaultValue={pack.eligibility} className={field}>
                      <option value="both">Individuel et collectif</option>
                      <option value="collectif">Collectif seulement</option>
                      <option value="individuel">Individuel seulement</option>
                      <option value="decouverte">Séance découverte</option>
                    </select>
                    <label className="flex items-center gap-2 text-sm">
                      <input type="hidden" name="isActive" value="0" />
                      <input
                        type="checkbox"
                        name="isActive"
                        value="1"
                        defaultChecked={pack.isActive}
                        className="size-4 accent-[var(--brand)]"
                      />
                      Active ({eligibilityLabel(pack.eligibility)})
                    </label>
                    <button type="submit" className="brand-btn brand-btn-sm rounded px-3 py-1">
                      Enregistrer
                    </button>
                  </AdminForm>
                  <AdminForm action={deleteCreditPack} confirmMessage="Confirmer la suppression ?" className="mt-2">
                    <input type="hidden" name="id" value={pack.id} />
                    <button
                      type="submit"
                      className="rounded border border-red-300 bg-red-50 px-3 py-1 text-sm text-red-800 hover:bg-red-100"
                    >
                      Supprimer
                    </button>
                  </AdminForm>
                  {pack._count.memberCards > 0 ? (
                    <div className="mt-3 rounded-lg border border-red-200 bg-red-50/60 p-3 text-sm">
                      <p className="text-red-900">
                        Cette carte a été achetée {pack._count.memberCards} fois.
                        {pack.isActive
                          ? " Pour la supprimer définitivement (cartes de test), décochez d'abord « Active » et enregistrez."
                          : " Elle n'est plus en vente. Suppression définitive possible (cartes de test)."}
                      </p>
                      {!pack.isActive ? (
                        <AdminForm
                          action={purgeCreditPack}
                          confirmMessage={`Supprimer DÉFINITIVEMENT « ${pack.name} » avec ses ${pack._count.memberCards} achat(s) (crédits et historique associés) ? Les comptes et les autres cartes ne sont pas touchés. Cette action est irréversible.`}
                          className="mt-2"
                        >
                          <input type="hidden" name="id" value={pack.id} />
                          <button
                            type="submit"
                            className="rounded border border-red-400 bg-red-100 px-3 py-1 text-sm font-medium text-red-900 hover:bg-red-200"
                          >
                            Supprimer définitivement avec les achats de test
                          </button>
                        </AdminForm>
                      ) : null}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </div>
  );
}
