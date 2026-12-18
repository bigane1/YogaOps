/** Aide affichée sous le champ « Créer un mot de passe ». */
export const PASSWORD_HELP =
  "Au moins 12 caractères, avec une majuscule, une minuscule, un chiffre et un symbole. Sans espace.";

export const PASSWORD_INVALID_MESSAGE =
  "Le mot de passe doit contenir au moins 12 caractères, une majuscule, une minuscule, un chiffre et un symbole, sans espace.";

export const PASSWORD_MISMATCH_MESSAGE = "Les mots de passe ne sont pas identiques.";

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/** null si le mot de passe respecte la règle. */
export function passwordIssue(password: string): string | null {
  if (
    password.length < 12 ||
    /\s/.test(password) ||
    !/[A-Z]/.test(password) ||
    !/[a-z]/.test(password) ||
    !/\d/.test(password) ||
    !/[^A-Za-z0-9]/.test(password)
  ) {
    return PASSWORD_INVALID_MESSAGE;
  }
  return null;
}
