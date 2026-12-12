/** Résultat d'une action d'administration : toujours un message visible pour la prof. */
export type AdminResult = { ok: true; message: string } | { ok: false; error: string };

export function adminOk(message: string): AdminResult {
  return { ok: true, message };
}

export function adminError(error: string): AdminResult {
  return { ok: false, error };
}
