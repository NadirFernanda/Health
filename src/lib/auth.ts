/**
 * Utilitários de autenticação — compatíveis com Edge Runtime (Web Crypto API apenas).
 * NÃO importar APIs Node.js neste módulo.
 */

export type UserRole = "ADMIN" | "MEDICO" | "CLINICA" | "PROFISSIONAL" | "PROPRIETARIO_SALA";

export const COOKIE_NAME = "medfreela_session";
export const COOKIE_MAX_AGE = 60 * 60 * 8; // 8 horas

const encoder = new TextEncoder();

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function fromHex(hex: string): ArrayBuffer {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes.buffer as ArrayBuffer;
}

async function getHmacKey(): Promise<CryptoKey> {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "[auth] AUTH_SECRET não definida ou demasiado curta (mínimo 32 caracteres). " +
        "Defina AUTH_SECRET no ficheiro .env do projecto."
    );
  }
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

/**
 * Cria um token HMAC-SHA256 assinado: base64url(payload).hexSig
 */
export async function createSessionToken(id: string, email: string, role: UserRole): Promise<string> {
  const payload = btoa(JSON.stringify({ id, sub: email, role, iat: Date.now() }))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
  const key = await getHmacKey();
  const sig = toHex(
    await crypto.subtle.sign("HMAC", key, encoder.encode(payload))
  );
  return `${payload}.${sig}`;
}

/**
 * Verifica a assinatura HMAC. Retorna true apenas se válido.
 */
export async function verifySessionToken(token: string): Promise<boolean> {
  try {
    const dot = token.lastIndexOf(".");
    if (dot === -1) return false;
    const payload = token.slice(0, dot);
    const sig = token.slice(dot + 1);
    if (!payload || !sig || sig.length !== 64) return false;
    const key = await getHmacKey();
    const validSignature = await crypto.subtle.verify(
      "HMAC",
      key,
      fromHex(sig),
      encoder.encode(payload)
    );
    if (!validSignature) return false;
    const session = getPayloadFromToken(token);
    if (!session) return false;
    const age = Date.now() - session.iat;
    return age >= 0 && age <= COOKIE_MAX_AGE * 1000;
  } catch {
    return false;
  }
}

/**
 * Extrai o payload completo do token sem verificar a assinatura (só usar após verifySessionToken).
 */
export function getPayloadFromToken(token: string): { id: string; sub: string; role: UserRole; iat: number } | null {
  try {
    const dot = token.lastIndexOf(".");
    if (dot === -1) return null;
    const payload = token.slice(0, dot);
    const padded = payload.replace(/-/g, "+").replace(/_/g, "/");
    const rem = padded.length % 4;
    const json = atob(rem === 0 ? padded : padded + "====".slice(rem));
    const parsed = JSON.parse(json);
    if (
      typeof parsed.id !== "string" ||
      typeof parsed.sub !== "string" ||
      !["ADMIN", "MEDICO", "CLINICA", "PROFISSIONAL", "PROPRIETARIO_SALA"].includes(parsed.role) ||
      !Number.isSafeInteger(parsed.iat) ||
      parsed.iat <= 0
    ) return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Extrai o payload sem verificar HMAC. Não usar para autenticação.
 */
export function decodeToken(token: string): { id: string; sub: string; role: UserRole; iat: number } | null {
  return getPayloadFromToken(token);
}
