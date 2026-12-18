"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { CGV_CHECKBOX_TEXT, WITHDRAWAL_CHECKBOX_TEXT } from "@/lib/consent-texts";

type Props = {
  /** Texte du bouton qui ouvre la fenêtre (ex. « Payer par carte bancaire »). */
  triggerLabel: string;
  triggerClassName?: string;
  triggerDisabled?: boolean;
  /** Récapitulatif de l'achat affiché dans la fenêtre. */
  summary: string;
  /** Carte de crédits : la 2e case (utilisation immédiate / rétractation) est obligatoire. */
  requireWithdrawal?: boolean;
  title?: string;
  /** Action serveur « sans paiement » (développement local uniquement). */
  localAction?: (formData: FormData) => void | Promise<void>;
};

function ConfirmButton({ ready }: { ready: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={!ready || pending}
      className="brand-btn rounded-lg px-4 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
    >
      {pending ? "Redirection…" : "Confirmer et payer"}
    </button>
  );
}

/**
 * Fenêtre modale de confirmation d'achat. À placer DANS le <form> de l'achat : les cases à cocher
 * (acceptCgv, acceptWithdrawalWaiver) et le bouton « Confirmer et payer » font alors partie du formulaire.
 * Les cases ne sont jamais pré-cochées ; « Confirmer et payer » reste désactivé tant qu'elles ne le
 * sont pas. Échap, « Annuler » ou un clic en dehors de la fenêtre la ferment.
 */
export function ConfirmPurchaseDialog({
  triggerLabel,
  triggerClassName = "brand-btn w-full rounded-lg px-4 py-2.5 text-sm",
  triggerDisabled = false,
  summary,
  requireWithdrawal = false,
  title = "Confirmez votre achat",
  localAction,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [cgv, setCgv] = useState(false);
  const [withdrawal, setWithdrawal] = useState(false);
  const ready = cgv && (!requireWithdrawal || withdrawal);

  return (
    <>
      <button
        type="button"
        disabled={triggerDisabled}
        onClick={() => dialogRef.current?.showModal()}
        className={`${triggerClassName} disabled:opacity-50`}
      >
        {triggerLabel}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="confirm-purchase-title"
        onClose={() => {
          setCgv(false);
          setWithdrawal(false);
        }}
        onKeyDown={(event) => {
          // Échap ferme la fenêtre (en plus du comportement natif du navigateur).
          if (event.key === "Escape") {
            event.preventDefault();
            dialogRef.current?.close();
          }
        }}
        onClick={(event) => {
          // Clic sur le fond assombri (en dehors du contenu) : fermeture.
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-[var(--border-soft)] bg-[var(--card)] p-0 text-[var(--foreground)] shadow-xl backdrop:bg-black/50"
      >
        <div className="max-h-[85vh] space-y-4 overflow-y-auto p-5">
          <h3
            id="confirm-purchase-title"
            className="font-display text-xl font-medium"
            style={{ color: "var(--brand)" }}
          >
            {title}
          </h3>

          <p className="rounded-lg bg-[var(--beige)] px-3 py-2 text-sm leading-relaxed">{summary}</p>

          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              name="acceptCgv"
              value="1"
              checked={cgv}
              onChange={(event) => setCgv(event.target.checked)}
              aria-label={CGV_CHECKBOX_TEXT}
              className="mt-0.5 size-4 shrink-0 accent-[var(--brand)]"
            />
            <span>
              J&apos;ai lu et j&apos;accepte les{" "}
              <Link href="/cgv" target="_blank" className="underline underline-offset-2">
                CGV
              </Link>
              , y compris les conditions d&apos;annulation.
            </span>
          </label>

          {requireWithdrawal ? (
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                name="acceptWithdrawalWaiver"
                value="1"
                checked={withdrawal}
                onChange={(event) => setWithdrawal(event.target.checked)}
                aria-label={WITHDRAWAL_CHECKBOX_TEXT}
                className="mt-0.5 size-4 shrink-0 accent-[var(--brand)]"
              />
              <span>{WITHDRAWAL_CHECKBOX_TEXT}</span>
            </label>
          ) : null}

          <p className="text-sm">
            Voir les{" "}
            <Link href="/tarifs" target="_blank" className="underline underline-offset-2">
              tarifs et conditions d&apos;annulation
            </Link>
          </p>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="brand-btn-secondary rounded-lg px-4 py-2.5 text-sm"
            >
              Annuler
            </button>
            <ConfirmButton ready={ready} />
          </div>

          {localAction ? (
            <button
              type="submit"
              formAction={localAction}
              disabled={!ready}
              className="brand-btn-secondary w-full rounded-lg px-4 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-50"
            >
              Obtenir sans paiement (local)
            </button>
          ) : null}
        </div>
      </dialog>
    </>
  );
}
