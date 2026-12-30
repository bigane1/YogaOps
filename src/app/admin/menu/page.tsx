export const dynamic = "force-dynamic";

import { AdminPageFrame, isAdminLoggedIn } from "@/components/admin-page-frame";
import { MenuFooterEditor } from "@/components/menu-footer-editor";
import { PageCopyEditor } from "@/components/page-copy-editor";
import { ensureSeedData } from "@/lib/db";
import { getSiteCopy } from "@/lib/site-copy";

export default async function AdminMenuPage() {
  await ensureSeedData();
  const isLogged = await isAdminLoggedIn();
  const copy = isLogged ? await getSiteCopy() : null;

  return (
    <AdminPageFrame title="Menu et pied de page" intro="Libellés du menu, du pied de page et descriptions SEO des pages.">
      {copy ? (
        <section className="brand-card mt-8 rounded-xl p-6">
          <MenuFooterEditor copy={copy} />
        </section>
      ) : null}
      {copy ? (
        <section className="brand-card mt-8 rounded-xl p-6">
          <PageCopyEditor
            copy={copy}
            title="Connexion, création de compte et Mon compte"
            previewUrl="/compte/connexion"
            pageFields={[
              { key: "loginEyebrow", label: "Surtitre connexion" },
              { key: "loginTitle", label: "Titre connexion" },
              { key: "loginEmailLabel", label: "Champ email" },
              { key: "loginPasswordLabel", label: "Champ mot de passe" },
              { key: "loginSubmit", label: "Bouton connexion" },
              { key: "loginNoAccount", label: "Texte pas encore de compte" },
              { key: "loginCreate", label: "Lien créer un compte" },
              { key: "signupEyebrow", label: "Surtitre inscription" },
              { key: "signupTitle", label: "Titre inscription" },
              { key: "signupHaveAccount", label: "Texte déjà inscrite" },
              { key: "signupLogin", label: "Lien se connecter" },
              { key: "compteGreeting", label: "Salutation" },
              { key: "compteTitle", label: "Titre Mon compte" },
              { key: "compteCreditsTitle", label: "Titre Mes crédits" },
              { key: "compteCoursesTitle", label: "Titre Mes cours" },
              { key: "compteUpcomingTitle", label: "Titre À venir" },
              { key: "compteHistoryTitle", label: "Titre Historique" },
              { key: "compteEmptyUpcoming", label: "Texte aucune réservation" },
              { key: "compteEmptyHistory", label: "Texte aucun cours passé" },
              { key: "compteViewCards", label: "Bouton Voir mes cartes" },
              { key: "compteBook", label: "Bouton Réserver une séance" },
              { key: "compteBuyCard", label: "Lien Acheter une carte" },
              { key: "compteNoActiveCard", label: "Texte aucune carte active" },
              { key: "memberNavDashboard", label: "Menu Tableau de bord" },
              { key: "memberNavCards", label: "Menu Mes cartes" },
              { key: "memberNavBook", label: "Menu Réserver" },
              { key: "memberNavProfile", label: "Menu Mon profil" },
              { key: "memberLogout", label: "Se déconnecter" },
              { key: "profileTitle", label: "Titre Mon profil" },
            ]}
          />
        </section>
      ) : null}
    </AdminPageFrame>
  );
}
