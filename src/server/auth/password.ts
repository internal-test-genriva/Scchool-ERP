/**
 * Password utilities — generation, hashing, strength rules.
 *
 * We use bcrypt-12 for hashing (was 10 across the codebase; 12 is the modern
 * minimum). Generation uses `crypto.randomInt` so the output is genuinely
 * unpredictable — replaces the old "lowercased employeeNo / admissionNo"
 * pattern which was trivially guessable.
 *
 * The generator deliberately avoids visually-ambiguous characters (0/O, 1/l/I)
 * so the password can be safely written on paper / SMS without confusion.
 */
import { randomInt } from "node:crypto";
import { hash } from "bcryptjs";
import { z } from "zod";

const ALPHABET_UPPER = "ABCDEFGHJKMNPQRSTUVWXYZ";
const ALPHABET_LOWER = "abcdefghjkmnpqrstuvwxyz";
const DIGITS = "23456789";
const SYMBOLS = "!@#$%&*?";

const ALL = ALPHABET_UPPER + ALPHABET_LOWER + DIGITS + SYMBOLS;

const BCRYPT_ROUNDS = 12;

export const MIN_PASSWORD_LENGTH = 10;

/** Strong password validation for human-set passwords. */
export const passwordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`)
  .max(128, "Password is too long")
  .refine((v) => /[a-z]/.test(v), "Must include a lowercase letter")
  .refine((v) => /[A-Z]/.test(v), "Must include an uppercase letter")
  .refine((v) => /[0-9]/.test(v), "Must include a digit");

/**
 * Generate a cryptographically random temporary password of `length` characters.
 * Guarantees ≥ 1 upper + 1 lower + 1 digit + 1 symbol.
 */
export function generateTempPassword(length = 12): string {
  if (length < 8) length = 8;
  const required = [
    pick(ALPHABET_UPPER),
    pick(ALPHABET_LOWER),
    pick(DIGITS),
    pick(SYMBOLS),
  ];
  const rest = Array.from({ length: length - required.length }, () => pick(ALL));
  return shuffle([...required, ...rest]).join("");
}

function pick(set: string): string {
  return set[randomInt(0, set.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(0, i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Standard project-wide hash function — bumps rounds to 12. */
export async function hashPassword(plain: string): Promise<string> {
  return hash(plain, BCRYPT_ROUNDS);
}

/**
 * Convenience: produce both the raw temp password (to show ONCE to the admin
 * creating the account) and the bcrypt hash to store in the DB.
 */
export async function generateAndHashTempPassword(length = 12) {
  const raw = generateTempPassword(length);
  const passwordHash = await hashPassword(raw);
  return { raw, passwordHash };
}
