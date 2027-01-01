"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateTarifsCopy } from "@/app/actions";
import { AdminDialog } from "@/components/admin-dialog";
import type { TarifsCopy } from "@/lib/tarifs-copy";

const fieldMd = "brand-field rounded-md px-3 py-2 text-sm";

const SECTIONS: Array<{
  title: string;
  fields: Array<{ key: keyof TarifsCopy; label: string; rows?: number }>;
}> = [
  {
    title: "Titre de la page",
    fields: [{ key: "pageTitle", label: "Titre de la page" }],
  },
  {
    title: "Introduction",
    fields: [{ key: "intro", label: "Introduction", rows: 4 }],
  },
  {
    title: "Tarifs",
    fields: [
      { key: "sectionTitle", label: "Titre de la section" },
      { key: "unitTitle", label: "Séance à l'unité" },
      { key: "discoveryLabel", label: "Séance découverte", rows: 2 },
      { key: "packsTitle", label: "Cartes de crédits" },
      { key: "packsCollectiveTitle", label: "Cartes cours collectifs" },
      { key: "packsIndividualTitle", label: "Cartes cours individuels" },
      { key: "packsAllTitle", label: "Cartes tous les cours" },
      { key: "buyPackLabel", label: "Bouton" },
      { key: "emptyPacks", label: "Texte si aucune carte" },
    ],
  },
  {
    title: "Utilisation des cartes",
    fields: [{ key: "packsNote", label: "Utilisation des cartes", rows: 3 }],
  },
  {
    title: "Paiement",
    fields: [
      { key: "paymentTitle", label: "Titre" },
      { key: "paymentText", label: "Paiement", rows: 3 },
    ],
  },
  {
    title: "Annulation par la cliente",
    fields: [
      { key: "cancelTitle", label: "Titre" },
      { key: "cancelCollective", label: "Cours collectifs", rows: 3 },
      { key: "cancelIndividual", label: "Cours individuels", rows: 3 },
      { key: "cancelIntro", label: "Introduction" },
      { key: "cancelCredit", label: "Séance payée avec un crédit", rows: 2 },
      { key: "cancelUnit", label: "Séance payée à l'unité", rows: 3 },
    ],
  },
  {
    title: "Annulation par YogaOps",
    fields: [{ key: "cancelByTeacher", label: "Annulation par YogaOps", rows: 3 }],
  },
  {
    title: "Rétractation",
    fields: [
      { key: "withdrawalTitle", label: "Titre" },
      { key: "withdrawalIntro", label: "Délai", rows: 3 },
      { key: "withdrawalUsed", label: "Crédits déjà utilisés", rows: 4 },
      { key: "withdrawalUnit", label: "Séance à l'unité", rows: 2 },
    ],
  },
  {
    title: "TVA",
    fields: [{ key: "paymentVat", label: "TVA et lien CGV", rows: 2 }],
  },
  {
    title: "Liens utiles",
    fields: [{ key: "withdrawalContact", label: "Contact pour la rétractation", rows: 2 }],
  },
];

function wrapSelection(value: string, start: number, end: number, before: string, after: string) {
  return `${value.slice(0, start)}${before}${value.slice(start, end) || "texte"}${after}${value.slice(end)}`;
}

export function TarifsEditor({ copy }: { copy: TarifsCopy }) {
  const router = useRouter();
  const [tarifs, setTarifs] = useState(copy);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function applyMarkup(key: keyof TarifsCopy, before: string, after = "") {
    const textarea = document.getElementById(`tarifs-${key}`) as HTMLTextAreaElement | null;
    const current = tarifs[key] ?? "";
    const start = textarea?.selectionStart ?? current.length;
    const end = textarea?.selectionEnd ?? current.length;
    setTarifs((prev) => ({ ...prev, [key]: wrapSelection(current, start, end, before, after) }));
  }

  async function save() {
    setLoading(true);
    setError(null);
    const result = await updateTarifsCopy(tarifs);
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setMessage("Les textes de la page Tarifs et conditions ont été enregistrés.");
    router.refresh();
  }

  return (
    <div className="grid gap-6">
      <p className="text-sm text-[var(--muted)]">
        Les prix, durées et validités restent gérés dans Cartes crédits. Un champ vide reprend le texte
        actuellement publié. Mise en forme : gras, liste à puces, lien.
      </p>
      {SECTIONS.map((section) => (
        <section key={section.title} className="grid gap-3">
          <h2 className="text-base font-medium" style={{ color: "var(--brand)" }}>
            {section.title}
          </h2>
          {section.fields.map((field) => (
            <label key={field.key} className="grid gap-1 text-sm">
              {field.label}
              <span className="flex flex-wrap gap-2">
                <button type="button" className="brand-btn-secondary rounded-md px-2 py-1 text-xs" onClick={() => applyMarkup(field.key, "**", "**")}>
                  Gras
                </button>
                <button type="button" className="brand-btn-secondary rounded-md px-2 py-1 text-xs" onClick={() => applyMarkup(field.key, "\n- ", "")}>
                  Liste
                </button>
                <button type="button" className="brand-btn-secondary rounded-md px-2 py-1 text-xs" onClick={() => applyMarkup(field.key, "[", "](/cgv)")}>
                  Lien
                </button>
              </span>
              <textarea
                id={`tarifs-${field.key}`}
                value={tarifs[field.key]}
                rows={field.rows ?? 2}
                onChange={(event) => setTarifs((prev) => ({ ...prev, [field.key]: event.target.value }))}
                className={fieldMd}
              />
            </label>
          ))}
        </section>
      ))}
      <button type="button" className="brand-btn w-fit rounded-lg px-5 py-2.5 text-sm" onClick={save} disabled={loading}>
        {loading ? "Enregistrement…" : "Enregistrer"}
      </button>
      {message ? (
        <AdminDialog title="Enregistré" variant="success" onClose={() => setMessage(null)}>
          {message}
        </AdminDialog>
      ) : null}
      {error ? (
        <AdminDialog title="Erreur" variant="error" onClose={() => setError(null)}>
          {error}
        </AdminDialog>
      ) : null}
    </div>
  );
}
