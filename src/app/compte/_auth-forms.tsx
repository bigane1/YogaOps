import Link from "next/link";
import { SiteNav } from "@/components/site-nav";
import { loginMember } from "@/app/member-actions";
import { SignupForm } from "@/app/compte/signup-form";
import { getSiteCopy } from "@/lib/site-copy";

const field = "brand-field rounded-md px-3 py-2.5 text-sm";

type AuthSearch = Promise<{ error?: string; next?: string }>;

function ErrorBanner({ code }: { code?: string }) {
  if (!code) return null;
  const messages: Record<string, string> = {
    credentials: "Email ou mot de passe incorrect.",
    exists: "Un compte existe déjà avec cet email. Connectez-vous.",
    invalid:
      "Le mot de passe doit contenir au moins 12 caractères, une majuscule, une minuscule, un chiffre et un symbole, sans espace.",
    mismatch: "Les mots de passe ne sont pas identiques.",
    email: "Adresse e-mail invalide.",
    profile: "Merci de renseigner le prénom et le nom.",
    consent:
      "Pour créer un compte, acceptez les conditions générales de vente, la politique de confidentialité et confirmez avoir pris connaissance du droit de rétractation.",
  };
  return (
    <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
      {messages[code] ?? "Une erreur est survenue."}
    </p>
  );
}

export async function ConnexionPage({
  searchParams,
}: {
  searchParams: AuthSearch;
}) {
  const params = await searchParams;
  const next = params.next || "/compte";
  const copy = await getSiteCopy();

  return (
    <div className="page-shell">
      <SiteNav />
      <main className="mx-auto w-full max-w-md px-5 py-10 md:px-8">
        <p className="text-sm font-medium uppercase tracking-wide text-[var(--muted)]">
          {copy.pages.loginEyebrow}
        </p>
        <h1 className="font-display mt-2 text-3xl font-medium tracking-tight">
          {copy.pages.loginTitle}
        </h1>
        <ErrorBanner code={params.error} />

        <form action={loginMember} className="brand-card mt-6 space-y-3 rounded-xl p-6">
          <input type="hidden" name="next" value={next} />
          <label className="block text-sm">
            {copy.pages.loginEmailLabel}
            <input name="email" type="email" required autoComplete="email" className={`${field} mt-1`} />
          </label>
          <label className="block text-sm">
            {copy.pages.loginPasswordLabel}
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className={`${field} mt-1`}
            />
          </label>
          <button type="submit" className="brand-btn w-full rounded-lg px-4 py-2.5 text-sm">
            {copy.pages.loginSubmit}
          </button>
        </form>

        <div className="brand-card-soft mt-4 rounded-xl p-4 text-sm">
          <p className="font-medium">{copy.pages.loginNoAccount}</p>
          <Link
            href={`/compte/inscription?next=${encodeURIComponent(next)}`}
            className="mt-2 inline-flex text-[var(--foreground)] underline underline-offset-2"
          >
            {copy.pages.loginCreate}
          </Link>
        </div>
      </main>
    </div>
  );
}

export async function InscriptionPage({
  searchParams,
}: {
  searchParams: AuthSearch;
}) {
  const params = await searchParams;
  const next = params.next || "/compte";
  const copy = await getSiteCopy();

  return (
    <div className="page-shell">
      <SiteNav />
      <main className="mx-auto w-full max-w-md px-5 py-10 md:px-8">
        <p className="text-sm font-medium uppercase tracking-wide text-[var(--muted)]">
          {copy.pages.signupEyebrow}
        </p>
        <h1 className="font-display mt-2 text-3xl font-medium tracking-tight">
          {copy.pages.signupTitle}
        </h1>
        <ErrorBanner code={params.error} />

        <SignupForm next={next} />

        <p className="mt-4 text-center text-sm text-[var(--muted)]">
          {copy.pages.signupHaveAccount}{" "}
          <Link
            href={`/compte/connexion?next=${encodeURIComponent(next)}`}
            className="text-[var(--foreground)] underline underline-offset-2"
          >
            {copy.pages.signupLogin}
          </Link>
        </p>
      </main>
    </div>
  );
}
