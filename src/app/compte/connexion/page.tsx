import { ConnexionPage } from "../_auth-forms";
import { pageMetadata } from "@/lib/page-seo";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return pageMetadata("connexion");
}

export default ConnexionPage;
