"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  createSessionToken,
  isAuthConfigured,
  verifyPassword,
} from "@/lib/auth";
import { consumeLoginAttempt, resetLoginAttempts } from "@/lib/rate-limit";

export interface LoginState {
  error?: string;
}

/** Chemin de retour sûr : interne au site, jamais une URL absolue. */
function safeRedirectPath(value: FormDataEntryValue | null): string {
  if (typeof value !== "string") return "/admin";
  if (!value.startsWith("/admin")) return "/admin";
  // `//evil.com` et `/\evil.com` sont interprétés comme des URL externes.
  if (value.startsWith("//") || value.startsWith("/\\")) return "/admin";
  return value;
}

async function getClientKey(): Promise<string> {
  const headerList = await headers();
  const forwardedFor = headerList.get("x-forwarded-for");
  if (forwardedFor) return forwardedFor.split(",")[0]!.trim();
  return headerList.get("x-real-ip") ?? "inconnu";
}

export async function login(
  _previousState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  if (!isAuthConfigured()) {
    return {
      error:
        "Authentification non configurée sur le serveur. Contactez le Pôle Gestion des adhérents et services numériques.",
    };
  }

  const clientKey = await getClientKey();
  const rateLimit = consumeLoginAttempt(clientKey);

  if (!rateLimit.allowed) {
    const minutes = Math.ceil(rateLimit.retryAfterSeconds / 60);
    return {
      error: `Trop de tentatives échouées. Réessayez dans ${minutes} minute${minutes > 1 ? "s" : ""}.`,
    };
  }

  // Une requête forgée peut transmettre n'importe quoi à la place du
  // formulaire : on refuse sans laisser remonter d'erreur serveur.
  if (!(formData instanceof FormData)) {
    return { error: "Requête invalide." };
  }

  const password = formData.get("password");

  if (typeof password !== "string" || password.length === 0) {
    return { error: "Veuillez saisir le mot de passe." };
  }

  if (!(await verifyPassword(password))) {
    return {
      error:
        rateLimit.remaining > 0
          ? `Mot de passe incorrect. ${rateLimit.remaining} tentative${rateLimit.remaining > 1 ? "s" : ""} restante${rateLimit.remaining > 1 ? "s" : ""}.`
          : "Mot de passe incorrect.",
    };
  }

  const token = await createSessionToken();
  if (!token) {
    return { error: "Session impossible à créer. Vérifiez la configuration du serveur." };
  }

  resetLoginAttempts(clientKey);

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });

  redirect(safeRedirectPath(formData.get("from")));
}

export async function logout(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
  redirect("/login");
}
