import Link from "next/link";

/**
 * Phrase sous le prix d'un cours. Le texte vient du champ admin « Cartes de crédits ».
 * « cartes de crédits » est un lien vers la page des cartes.
 */
export function CreditsLine({ text }: { text: string }) {
  const sentence = text.trim();
  if (!sentence) return null;
  const needle = "cartes de crédits";
  const at = sentence.toLowerCase().indexOf(needle);

  return (
    <p className="mt-2">
      {at === -1 ? (
        <Link href="/compte/cartes" className="underline underline-offset-2">
          {sentence}
        </Link>
      ) : (
        <>
          {sentence.slice(0, at)}
          <Link href="/compte/cartes" className="underline underline-offset-2">
            {sentence.slice(at, at + needle.length)}
          </Link>
          {sentence.slice(at + needle.length)}
        </>
      )}
    </p>
  );
}
