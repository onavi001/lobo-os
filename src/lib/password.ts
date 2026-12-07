import "server-only";
import { randomInt } from "node:crypto";

// Sin caracteres que se confunden al dictarlos o leerlos (0/O, 1/l/I).
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/** Contraseña temporal fácil de dictar: "lobo-xxxx-xxxx". */
export function temporaryPassword(): string {
  const chunk = () =>
    Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  return `lobo-${chunk()}-${chunk()}`;
}

export const MIN_PASSWORD_LENGTH = 8;
