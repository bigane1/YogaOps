"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutMember } from "@/app/member-actions";

export function MemberSubnav({
  labels,
}: {
  labels?: {
    dashboard: string;
    cards: string;
    book: string;
    profile: string;
    logout: string;
  };
}) {
  const pathname = usePathname();
  const items = [
    { href: "/compte", label: labels?.dashboard ?? "Tableau de bord" },
    { href: "/compte/cartes", label: labels?.cards ?? "Mes cartes" },
    { href: "/reserver-une-seance", label: labels?.book ?? "Réserver" },
    { href: "/compte/profil", label: labels?.profile ?? "Mon profil" },
  ];

  return (
    <nav
      className="scrollbar-hide mt-4 -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 md:flex-wrap md:overflow-visible"
      aria-label="Espace membre"
    >
      {items.map((item) => {
        const active =
          item.href === "/compte"
            ? pathname === "/compte"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`shrink-0 whitespace-nowrap rounded-md px-3 py-2 text-sm ${
              active ? "brand-badge-ok font-semibold" : "brand-btn-secondary"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
      <form action={logoutMember} className="ml-4 shrink-0">
        <button
          type="submit"
          className="bg-transparent px-1 py-2 text-sm underline underline-offset-2"
        >
          {labels?.logout ?? "Se déconnecter"}
        </button>
      </form>
    </nav>
  );
}
