/**
 * Session d'administration : jeton signé HMAC-SHA256, sans dépendance externe.
 *
 * Ce module doit rester compatible Edge (il est importé par le middleware) :
 * uniquement l'API Web Crypto, jamais `node:crypto`.
 */

export const SESSION_COOKIE = "feg_admin_session";
export const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;

const encoder = new TextEncoder();

/**
 * Renvoie le secret de signature, ou `null` s'il est absent ou trop court.
 * Un secret manquant doit fermer l'accès, jamais l'ouvrir.
 */
function getAuthSecret(): string | null {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) return null;
  return secret;
}

function getAdminPassword(): string | null {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return null;
  return password;
}

export function isAuthConfigured(): boolean {
  return getAuthSecret() !== null && getAdminPassword() !== null;
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecode(value: string): Uint8Array | null {
  try {
    const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
    const padding = "=".repeat((4 - (normalized.length % 4)) % 4);
    const binary = atob(normalized + padding);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

/** Comparaison à temps constant : ne révèle pas où deux condensats divergent. */
function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function hmac(payload: string, secret: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return new Uint8Array(signature);
}

async function sha256(value: string): Promise<Uint8Array> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return new Uint8Array(digest);
}

/**
 * Compare le mot de passe saisi au mot de passe attendu.
 *
 * Les deux valeurs sont d'abord condensées : la comparaison porte donc sur
 * deux tableaux de 32 octets, ce qui évite de divulguer la longueur du
 * mot de passe attendu par le temps de réponse.
 */
export async function verifyPassword(candidate: string): Promise<boolean> {
  const expected = getAdminPassword();
  if (!expected) return false;
  const [candidateDigest, expectedDigest] = await Promise.all([
    sha256(candidate),
    sha256(expected),
  ]);
  return timingSafeEqual(candidateDigest, expectedDigest);
}

/** Crée un jeton `<payload>.<signature>` valable `SESSION_MAX_AGE_SECONDS`. */
export async function createSessionToken(): Promise<string | null> {
  const secret = getAuthSecret();
  if (!secret) return null;
  const payload = base64UrlEncode(
    encoder.encode(
      JSON.stringify({
        exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
      }),
    ),
  );
  const signature = base64UrlEncode(await hmac(payload, secret));
  return `${payload}.${signature}`;
}

/** Vérifie la signature puis l'expiration. Toute anomalie refuse l'accès. */
export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const secret = getAuthSecret();
  if (!secret) return false;

  const separator = token.lastIndexOf(".");
  if (separator <= 0) return false;

  const payload = token.slice(0, separator);
  const providedSignature = base64UrlDecode(token.slice(separator + 1));
  if (!providedSignature) return false;

  const expectedSignature = await hmac(payload, secret);
  if (!timingSafeEqual(providedSignature, expectedSignature)) return false;

  const decodedPayload = base64UrlDecode(payload);
  if (!decodedPayload) return false;

  try {
    const { exp } = JSON.parse(new TextDecoder().decode(decodedPayload)) as {
      exp?: number;
    };
    if (typeof exp !== "number") return false;
    return exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}
