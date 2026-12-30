"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateSiteCopy } from "@/app/actions";
import { AdminDialog } from "@/components/admin-dialog";
import type { SiteCopy } from "@/lib/site-copy-defaults";

const fieldMd = "brand-field rounded-md px-3 py-2 text-sm";

const TARIF_FIELDS: Array<{ key: keyof SiteCopy["tarifs"]; label: string; rows?: number }> = [
  { key: "pageTitle", label: "Titre de la page" },
  { key: "sectionTitle", label: "Titre de la section Tarifs" },
  { key: "intro", label: "Introduction", rows: 3 },
  { key: "unitTitle", label: "Titre séance à l'unité" },
  { key: "discoveryLabel", label: "Séance découverte ({discoveryPrice})" },
  { key: "packsTitle", label: "Titre cartes de crédits" },
  { key: "packsCollectiveTitle", label: "Titre cartes collectives" },
  { key: "packsIndividualTitle", label: "Titre cartes individuelles" },
  { key: "packsAllTitle", label: "Titre cartes tous les cours" },
  { key: "packsNote", label: "Note sur les cartes", rows: 2 },
  { key: "buyPackLabel", label: "Bouton acheter une carte" },
  { key: "emptyPacks", label: "Texte si aucune carte" },
  { key: "paymentTitle", label: "Titre paiement" },
  { key: "paymentText", label: "Texte paiement", rows: 2 },
  { key: "paymentVat", label: "Texte TVA", rows: 2 },
  { key: "cancelTitle", label: "Titre annulation" },
  { key: "cancelCollective", label: "Annulation cours collectifs ({collectiveCancelHours})", rows: 2 },
  { key: "cancelIndividual", label: "Annulation cours individuels ({individualCancelHours})", rows: 2 },
  { key: "cancelIntro", label: "Introduction des cas d'annulation" },
  { key: "cancelCredit", label: "Annulation payée avec un crédit", rows: 2 },
  { key: "cancelUnit", label: "Annulation payée à l'unité ({unitCreditMonths})", rows: 2 },
  { key: "cancelByTeacher", label: "Annulation par YogaOps", rows: 2 },
  { key: "withdrawalTitle", label: "Titre rétractation" },
  { key: "withdrawalIntro", label: "Rétractation ({withdrawalDays})", rows: 2 },
  { key: "withdrawalUsed", label: "Rétractation après utilisation", rows: 3 },
  { key: "withdrawalUnit", label: "Séance à l'unité et rétractation", rows: 2 },
  { key: "withdrawalContact", label: "Contact rétractation ({email})" },
];

export function TarifsEditor({ copy }: { copy: SiteCopy }) {
  const router = useRouter();
  const [tarifs, setTarifs] = useState(copy.tarifs);
  const [seoTitle, setSeoTitle] = useState(copy.seo.tarifs.title);
  const [seoDescription, setSeoDescription] = useState(copy.seo.tarifs.description);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const sectionIds = (tarifs.sectionOrder || "prices,cancel,withdrawal")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const sectionLabels: Record<string, string> = {
    prices: "Tarifs",
    cancel: "Annulation",
    withdrawal: "Rétractation",
  };

  function moveSection(index: number, direction: -1 | 1) {
    const next = [...sectionIds];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    setTarifs((current) => ({ ...current, sectionOrder: next.join(",") }));
  }

  async function save() {
    const result = await updateSiteCopy({
      tarifs,
      seo: { tarifs: { title: seoTitle, description: seoDescription } },
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setMessage("La page Tarifs et conditions a été enregistrée. La page publique est à jour.");
    router.refresh();
  }

  return (
    <div className="grid gap-3">
      <label className="grid gap-1 text-sm">
        Titre de l&apos;onglet
        <input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} className={fieldMd} />
      </label>
      <label className="grid gap-1 text-sm">
        Description Google
        <textarea value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} rows={2} className={fieldMd} />
      </label>
      <div className="grid gap-2">
        <p className="text-sm font-medium">Ordre des sections</p>
        {sectionIds.map((id, index) => (
          <div key={id} className="flex flex-wrap items-center gap-2 rounded-md border border-[var(--border-soft)] px-3 py-2 text-sm">
            <span className="flex-1">{sectionLabels[id] ?? id}</span>
            <button type="button" className="brand-btn-secondary rounded-md px-2 py-1 text-xs" onClick={() => moveSection(index, -1)}>
              Monter
            </button>
            <button type="button" className="brand-btn-secondary rounded-md px-2 py-1 text-xs" onClick={() => moveSection(index, 1)}>
              Descendre
            </button>
          </div>
        ))}
      </div>
      {TARIF_FIELDS.map((field) => (
        <label key={field.key} className="grid gap-1 text-sm">
          {field.label}
          {field.rows ? (
            <textarea
              value={tarifs[field.key]}
              onChange={(e) => setTarifs((current) => ({ ...current, [field.key]: e.target.value }))}
              rows={field.rows}
              className={fieldMd}
            />
          ) : (
            <input
              value={tarifs[field.key]}
              onChange={(e) => setTarifs((current) => ({ ...current, [field.key]: e.target.value }))}
              className={fieldMd}
            />
          )}
        </label>
      ))}
      <p className="text-sm text-[var(--muted)]">
        Mise en forme possible dans les textes : **gras**, listes avec « - », liens [texte](/cgv), titres ##.
      </p>
      <p className="text-sm text-[var(--muted)]">
        Les prix, durées, places et validités affichés viennent des cours et des cartes. Modifiez-les dans Cours et Cartes crédits.
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={save} className="brand-btn w-fit rounded-lg px-4 py-2 text-sm">
          Enregistrer
        </button>
        <button type="button" onClick={() => setPreview((value) => !value)} className="brand-btn-secondary rounded-lg px-4 py-2 text-sm">
          {preview ? "Masquer l'aperçu" : "Aperçu"}
        </button>
        <a href="/tarifs" target="_blank" rel="noreferrer" className="brand-btn-secondary rounded-lg px-4 py-2 text-sm">
          Voir la page publique
        </a>
      </div>
      {preview ? (
        <div className="brand-card rounded-xl p-4 text-sm">
          <p className="text-2xl font-semibold" style={{ color: "var(--brand)" }}>
            {tarifs.pageTitle}
          </p>
          <p className="mt-3 font-medium">{tarifs.sectionTitle}</p>
          <p className="mt-2 whitespace-pre-line text-[var(--muted)]">{tarifs.intro}</p>
          <p className="mt-4 font-medium">{tarifs.cancelTitle}</p>
          <p className="mt-2 whitespace-pre-line text-[var(--muted)]">{tarifs.cancelCollective}</p>
          <p className="mt-4 font-medium">{tarifs.withdrawalTitle}</p>
          <p className="mt-2 whitespace-pre-line text-[var(--muted)]">{tarifs.withdrawalIntro}</p>
        </div>
      ) : null}
      {message ? (
        <AdminDialog title="Enregistrement réussi" variant="success" onClose={() => setMessage(null)}>
          <p>{message}</p>
        </AdminDialog>
      ) : null}
      {error ? (
        <AdminDialog title="Erreur" variant="error" onClose={() => setError(null)}>
          <p>{error}</p>
        </AdminDialog>
      ) : null}
    </div>
  );
}
