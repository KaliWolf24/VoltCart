import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Resend from "next-auth/providers/resend";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "./prisma";

async function sendMagicLink(to: string, url: string, from: string) {
  const key = process.env.AUTH_RESEND_KEY;
  if (key) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to,
        subject: "Sign in to Voltcart",
        html: `<p>Sign in to Voltcart:</p><p><a href="${url}">${url}</a></p>`,
      }),
    });
    if (!res.ok) throw new Error(`Resend rejected the sign-in email (${res.status})`);
    return;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_RESEND_KEY is required to send magic links");
  }
  console.info(`Magic link for ${to}: ${url}`);
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  trustHost: true,
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = z.object({ email: z.string().email(), password: z.string().min(8) }).safeParse(raw);
        if (!parsed.success) return null;
        const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
        if (!user?.passwordHash) return null;
        const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!ok) return null;
        return { id: user.id, email: user.email, name: user.name };
      },
    }),
    Resend({
      apiKey: process.env.AUTH_RESEND_KEY ?? "unset",
      from: process.env.EMAIL_FROM ?? "Voltcart <orders@localhost>",
      async sendVerificationRequest({ identifier, url, provider }) {
        await sendMagicLink(identifier, url, provider.from ?? "Voltcart <orders@localhost>");
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      const current = token as { uid?: string; role?: "ADMIN" | "CUSTOMER" };
      const id = user?.id ?? current.uid;
      if (id) {
        const dbUser = await prisma.user.findUnique({ where: { id } });
        current.uid = id;
        current.role = dbUser?.role ?? "CUSTOMER";
      }
      return current;
    },
    async session({ session, token }) {
      const current = token as { uid?: string; role?: "ADMIN" | "CUSTOMER" };
      if (session.user) {
        session.user.id = current.uid ?? "";
        session.user.role = current.role ?? "CUSTOMER";
      }
      return session;
    },
  },
});
