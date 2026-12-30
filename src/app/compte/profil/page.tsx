export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { SiteNav } from "@/components/site-nav";
import { MemberSubnav } from "@/components/member-subnav";
import { completeMemberProfile, updateMarketingConsent } from "@/app/member-actions";
import { MARKETING_CHECKBOX_TEXT } from "@/lib/consent-texts";
import { getCurrentMember } from "@/lib/member-auth";
import { getSiteCopy } from "@/lib/site-copy";

const field = "brand-field rounded-md px-3 py-2.5 text-sm";

type Props = { searchParams: Promise<{ next?: string; error?: string; marketing?: string }> };

export default async function ProfilPage({ searchParams }: Props) {
  const member = await getCurrentMember();
  if (!member) redirect("/compte/connexion?next=/compte/profil");

  const params = await searchParams;
  const next = params.next || "/compte";
  const copy = await getSiteCopy();

  return (
    <div className="page-shell">
      <SiteNav />
      <main className="mx-auto w-full max-w-2xl px-5 py-10 md:px-8">
        <h1 className="font-display text-3xl font-medium tracking-tight">{copy.pages.profileTitle}</h1>
        <MemberSubnav
          labels={{
            dashboard: copy.pages.memberNavDashboard,
            cards: copy.pages.memberNavCards,
            book: copy.pages.memberNavBook,
            profile: copy.pages.memberNavProfile,
            logout: copy.pages.memberLogout,
          }}
        />

        {params.error === "profile" ? (
          <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            Le prénom et le nom sont obligatoires.
          </p>
        ) : null}

        <form action={completeMemberProfile} className="brand-card mt-6 space-y-3 rounded-xl p-6">
          <input type="hidden" name="next" value={next} />
          <p className="text-sm text-[var(--muted)]">Email : {member.email}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              Prénom
              <input
                name="firstName"
                required
                defaultValue={member.firstName}
                className={`${field} mt-1`}
              />
            </label>
            <label className="block text-sm">
              Nom
              <input
                name="lastName"
                required
                defaultValue={member.lastName}
                className={`${field} mt-1`}
              />
            </label>
          </div>
          <label className="block text-sm">
            Téléphone
            <input
              name="phone"
              type="tel"
              defaultValue={member.phone}
              className={`${field} mt-1`}
            />
          </label>
          <button type="submit" className="brand-btn rounded-lg px-4 py-2.5 text-sm">
            Enregistrer
          </button>
        </form>

        <form action={updateMarketingConsent} className="brand-card mt-6 space-y-3 rounded-xl p-6">
          <h2 className="font-display text-lg font-medium">Actualités</h2>
          {params.marketing === "ok" ? (
            <p className="rounded-lg border border-[var(--border-soft)] bg-[var(--accent-soft)] px-3 py-2 text-sm">
              Votre choix a été enregistré.
            </p>
          ) : null}
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              name="acceptMarketing"
              value="1"
              defaultChecked={member.marketingOptIn}
              className="mt-0.5 size-4 shrink-0 accent-[var(--brand)]"
            />
            <span>{MARKETING_CHECKBOX_TEXT}</span>
          </label>
          <button type="submit" className="brand-btn rounded-lg px-4 py-2.5 text-sm">
            Enregistrer mon choix
          </button>
        </form>
      </main>
    </div>
  );
}
