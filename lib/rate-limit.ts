/**
 * Limitation des tentatives de connexion, par adresse IP.
 *
 * Le compteur vit en mémoire du processus : il est remis à zéro à chaque
 * redémarrage et n'est pas partagé entre plusieurs instances serverless.
 * C'est volontairement simple — cela suffit à rendre une attaque par
 * force brute impraticable, mais ce n'est pas un verrou distribué.
 */

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_TRACKED_CLIENTS = 5_000;

interface AttemptRecord {
  count: number;
  firstAttemptAt: number;
}

const attempts = new Map<string, AttemptRecord>();

function purgeExpired(now: number): void {
  for (const [key, record] of attempts) {
    if (now - record.firstAttemptAt > WINDOW_MS) attempts.delete(key);
  }
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/** Consomme une tentative pour cette clé et indique si elle est autorisée. */
export function consumeLoginAttempt(key: string): RateLimitResult {
  const now = Date.now();
  purgeExpired(now);

  // Garde-fou mémoire : au-delà du seuil, on repart d'une table vide
  // plutôt que de laisser la Map croître sans borne.
  if (attempts.size > MAX_TRACKED_CLIENTS) attempts.clear();

  const record = attempts.get(key);

  if (!record || now - record.firstAttemptAt > WINDOW_MS) {
    attempts.set(key, { count: 1, firstAttemptAt: now });
    return { allowed: true, remaining: MAX_ATTEMPTS - 1, retryAfterSeconds: 0 };
  }

  record.count += 1;

  if (record.count > MAX_ATTEMPTS) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil((record.firstAttemptAt + WINDOW_MS - now) / 1000),
    };
  }

  return {
    allowed: true,
    remaining: MAX_ATTEMPTS - record.count,
    retryAfterSeconds: 0,
  };
}

/** Efface le compteur après une connexion réussie. */
export function resetLoginAttempts(key: string): void {
  attempts.delete(key);
}
