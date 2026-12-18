"use client";

import Link from "next/link";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { registerMember } from "@/app/member-actions";
import { MARKETING_CHECKBOX_TEXT } from "@/lib/consent-texts";
import {
  PASSWORD_HELP,
  PASSWORD_MISMATCH_MESSAGE,
  isValidEmail,
  passwordIssue,
} from "@/lib/password-rules";

const field = "brand-field rounded-md px-3 py-2.5 text-sm";

function PasswordField({
  name,
  autoComplete,
  value,
  onChange,
  label,
}: {
  name: string;
  autoComplete: string;
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <span className="sr-only">{label}</span>
      <input
        name={name}
        type={visible ? "text" : "password"}
        required
        autoComplete={autoComplete}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`${field} w-full pr-10`}
      />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-[var(--muted)]"
        aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
      >
        {visible ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
      </button>
    </div>
  );
}

export function SignupForm({ next }: { next: string }) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [legal, setLegal] = useState(false);

  const emailError = email.length > 0 && !isValidEmail(email.trim()) ? "Adresse e-mail invalide." : "";
  const passwordError = password.length > 0 ? (passwordIssue(password) ?? "") : "";
  const confirmError =
    confirm.length > 0 && confirm !== password ? PASSWORD_MISMATCH_MESSAGE : "";

  const canSubmit =
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    isValidEmail(email.trim()) &&
    passwordIssue(password) === null &&
    confirm === password &&
    legal;

  return (
    <form action={registerMember} className="brand-card mt-6 space-y-3 rounded-xl p-6">
      <input type="hidden" name="next" value={next} />

      <label className="block text-sm">
        Prénom*
        <input
          name="firstName"
          required
          autoComplete="given-name"
          value={firstName}
          onChange={(event) => setFirstName(event.target.value)}
          className={`${field} mt-1`}
        />
      </label>

      <label className="block text-sm">
        Nom*
        <input
          name="lastName"
          required
          autoComplete="family-name"
          value={lastName}
          onChange={(event) => setLastName(event.target.value)}
          className={`${field} mt-1`}
        />
      </label>

      <label className="block text-sm">
        E-mail*
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={`${field} mt-1`}
        />
        {emailError ? <span className="mt-1 block text-xs text-red-700">{emailError}</span> : null}
      </label>

      <label className="block text-sm">
        Téléphone
        <input name="phone" type="tel" autoComplete="tel" className={`${field} mt-1`} />
      </label>

      <label className="block text-sm">
        Créer un mot de passe*
        <span className="mt-1 block">
          <PasswordField
            name="password"
            autoComplete="new-password"
            value={password}
            onChange={setPassword}
            label="Créer un mot de passe"
          />
        </span>
        <span className="mt-1 block text-xs text-[var(--muted)]">{PASSWORD_HELP}</span>
        {passwordError ? <span className="mt-1 block text-xs text-red-700">{passwordError}</span> : null}
      </label>

      <label className="block text-sm">
        Confirmer le mot de passe*
        <span className="mt-1 block">
          <PasswordField
            name="passwordConfirm"
            autoComplete="new-password"
            value={confirm}
            onChange={setConfirm}
            label="Confirmer le mot de passe"
          />
        </span>
        {confirmError ? <span className="mt-1 block text-xs text-red-700">{confirmError}</span> : null}
      </label>

      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          name="acceptMarketing"
          value="1"
          className="mt-0.5 size-4 shrink-0 accent-[var(--brand)]"
        />
        <span>{MARKETING_CHECKBOX_TEXT}</span>
      </label>

      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          name="acceptLegal"
          value="1"
          checked={legal}
          onChange={(event) => setLegal(event.target.checked)}
          className="mt-0.5 size-4 shrink-0 accent-[var(--brand)]"
        />
        <span>
          J&apos;accepte les{" "}
          <Link
            href="/cgv"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
          >
            conditions générales de vente
          </Link>{" "}
          et la{" "}
          <Link
            href="/politique-de-confidentialite"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
          >
            politique de confidentialité
          </Link>
          , et je confirme avoir pris connaissance de mon{" "}
          <Link
            href="/tarifs"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
          >
            droit de rétractation
          </Link>
          .
        </span>
      </label>

      <button
        type="submit"
        disabled={!canSubmit}
        className="brand-btn w-full rounded-lg px-4 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
      >
        Créer mon compte
      </button>
    </form>
  );
}
