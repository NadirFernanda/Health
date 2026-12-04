/**
 * Helpers de autenticação para API Routes e Server Components (Node.js runtime).
 * NÃO usar no middleware (Edge Runtime).
 */
import { cookies } from "next/headers";
import { verifySessionToken, getPayloadFromToken, COOKIE_NAME, UserRole } from "./auth";
import { prisma } from "./db";
import { type AdminModule, type AccessLevel, checkModuleAccess } from "./admin-permissions";
import Redis from "ioredis";

let _redis: Redis | null = null;
function getRedis(): Redis {
  if (!_redis) {
    _redis = new Redis(process.env.REDIS_URL ?? "redis://localhost:6379", {
      maxRetriesPerRequest: 1,
      connectTimeout: 2000,
      enableOfflineQueue: false,
      lazyConnect: true,
    });
    _redis.on("error", () => {});
  }
  return _redis;
}

export type SessionPayload = { id: string; sub: string; role: UserRole };

export async function getAuthSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  if (!(await verifySessionToken(token))) return null;

  const payload = getPayloadFromToken(token);
  if (!payload) return null;

  // Rejeitar sessões emitidas antes de um reset de password
  try {
    const r = getRedis();
    const changedAt = await r.get(`pwchanged:${payload.id}`);
    if (changedAt) {
      const tokenIat = (payload as unknown as { iat?: number }).iat ?? 0;
      if (tokenIat < Number(changedAt)) return null;
    }
  } catch {
    // Redis indisponível — falhar aberto (não bloquear utilizadores legítimos)
  }

  return payload;
}

export async function requireSession(
  role?: UserRole
): Promise<{ session: SessionPayload } | Response> {
  const session = await getAuthSession();
  if (!session)
    return Response.json({ error: "Não autenticado" }, { status: 401 });
  if (role && session.role !== role)
    return Response.json({ error: "Sem permissão" }, { status: 403 });
  return { session };
}

export async function getProfissionalFromSession(session: SessionPayload) {
  return prisma.profissional.findUnique({ where: { userId: session.id } });
}

export async function getClinicaFromSession(session: SessionPayload) {
  return prisma.clinica.findUnique({ where: { userId: session.id } });
}

export async function getConsultorioFromSession(session: SessionPayload) {
  return prisma.consultorio.findUnique({ where: { userId: session.id } });
}

/**
 * Verifica sessão ADMIN + permissão de módulo.
 * null adminRole = master = acesso total.
 * Retorna { session, adminRole } se autorizado, ou Response (401/403) se não.
 */
export async function requireAdminAccess(
  module: AdminModule,
  minAccess: AccessLevel = "read"
): Promise<{ session: SessionPayload; adminRole: string | null } | Response> {
  const auth = await requireSession("ADMIN");
  if (auth instanceof Response) return auth;
  const { session } = auth;

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: { adminRole: true, role: true },
  });
  if (!user || user.role !== "ADMIN") {
    return Response.json({ error: "Sem permissão" }, { status: 403 });
  }
  const adminRole = user.adminRole; // null = master

  const allowed = await checkModuleAccess(session.id, adminRole, module, minAccess);
  if (!allowed) {
    return Response.json(
      { error: "Sem permissão para este módulo", module, required: minAccess },
      { status: 403 }
    );
  }
  return { session, adminRole };
}

/** Verifica se o utilizador é master (adminRole null). Retorna 403 caso contrário. */
export async function requireMaster(): Promise<{ session: SessionPayload } | Response> {
  const auth = await requireSession("ADMIN");
  if (auth instanceof Response) return auth;
  const { session } = auth;

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: { adminRole: true, role: true },
  });
  if (!user || user.role !== "ADMIN" || user.adminRole !== null) {
    return Response.json({ error: "Acesso restrito ao master admin" }, { status: 403 });
  }
  return { session };
}
