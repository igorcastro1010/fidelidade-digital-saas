import { DatabaseUnavailable } from "@/db/connection";
import { localDemo } from "@/lib/demo";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getDb, ensureDbReady } from "@/db";
import * as schema from "@/db/schema";
import { sendEmail } from "@/lib/email";

const globalForAuth = globalThis as unknown as {
  __selooAuth?: ReturnType<typeof createAuthInstance>;
};

function createAuthInstance() {
  const db = getDb();
  const baseURL =
    process.env.BETTER_AUTH_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    "http://localhost:3000";
  const secret =
    process.env.BETTER_AUTH_SECRET?.trim() ||
    "seloo-dev-only-secret-change-this-in-production-32chars";

  const production = Boolean(process.env.VERCEL) || (process.env.NODE_ENV === "production" && !localDemo());
  const qr = process.env.QR_TOKEN_SECRET?.trim() ?? "";
  if (production && (!URL.canParse(baseURL) || !baseURL.startsWith("https://") ||
    new URL(baseURL).origin !== baseURL || process.env.BETTER_AUTH_URL !== baseURL ||
    process.env.NEXT_PUBLIC_APP_URL !== baseURL || qr.length < 32 || qr === secret ||
    (process.env.BETTER_AUTH_SECRET?.trim().length ?? 0) < 32)) {
    throw new DatabaseUnavailable();
  }
  return betterAuth({
    logger: { disabled: production },
    databaseHooks: {
      user: {
        create: {
          async before(user) {
            if (!localDemo() && /\.demo$/i.test(user.email)) return false;
          },
        },
      },
      session: {
        create: {
          async before(session) {
            if (!localDemo()) {
              const current = await db.query.user.findFirst({ where: (u, { eq }) => eq(u.id, session.userId) });
              if (!current || /\.demo$/i.test(current.email)) return false;
            }
          },
        },
      },
    },
    appName: "Seloo",
    baseURL,
    secret,
    trustedOrigins: production ? [baseURL] : [baseURL, "http://localhost:3000", "http://127.0.0.1:3000"],
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
      },
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      revokeSessionsOnPasswordReset: true,
      requireEmailVerification: false,
      async sendResetPassword({ user, url }) {
        await sendEmail({
          to: user.email,
          subject: "Redefinição de senha — Seloo",
          text: `Olá, ${user.name}.\n\nUse o link abaixo para redefinir sua senha:\n${url}\n\nSe você não solicitou, ignore este e-mail.`,
          html: `<p>Olá, <strong>${user.name.replace(/[<>&]/g, "")}</strong>.</p><p><a href="${url}">Clique aqui para redefinir sua senha</a>.</p><p>Se você não solicitou, ignore este e-mail.</p>`,
        });
      },
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "user",
          input: false,
        },
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 14, // 14 dias
      updateAge: 60 * 60 * 24,
      cookieCache: {
        enabled: false,
        maxAge: 60 * 5,
      },
    },
    advanced: {
      useSecureCookies: production,
    },
    plugins: [nextCookies()],
  });
}

export async function getAuth() {
  await ensureDbReady();
  if (!globalForAuth.__selooAuth) {
    globalForAuth.__selooAuth = createAuthInstance();
  }
  return globalForAuth.__selooAuth;
}

export function resetAuthInstance() {
  globalForAuth.__selooAuth = undefined;
}
