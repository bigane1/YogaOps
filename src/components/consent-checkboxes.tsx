import Link from "next/link";
import { WITHDRAWAL_CHECKBOX_TEXT } from "@/lib/legal-consent";

/**
 * Case CGV obligatoire, non pré-cochée. L'attribut `required` bloque l'envoi du formulaire
 * (donc le paiement) tant qu'elle n'est pas cochée ; le serveur revérifie.
 */
export function CgvCheckbox({ disabled = false }: { disabled?: boolean }) {
  return (
    <label className="flex items-start gap-2 text-sm">
      <input
        type="checkbox"
        name="acceptCgv"
        value="1"
        required
        disabled={disabled}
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
  );
}

/** Deuxième case obligatoire pour l'achat d'une carte de crédits. */
export function WithdrawalCheckbox({ disabled = false }: { disabled?: boolean }) {
  return (
    <label className="flex items-start gap-2 text-sm">
      <input
        type="checkbox"
        name="acceptWithdrawalWaiver"
        value="1"
        required
        disabled={disabled}
        className="mt-0.5 size-4 shrink-0 accent-[var(--brand)]"
      />
      <span>{WITHDRAWAL_CHECKBOX_TEXT}</span>
    </label>
  );
}
