import type { NextAuthOptions } from "next-auth";
import GitHubProvider from "next-auth/providers/github";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "@codesync/db";

const providers: NextAuthOptions["providers"] = [];

if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
  providers.push(
    GitHubProvider({
      clientId: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
    })
  );
}

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    })
  );
}

// Developer quick profile sign-in (enabled in dev or when ENABLE_DEMO_LOGIN=true)
if (process.env.NODE_ENV !== "production" || process.env.ENABLE_DEMO_LOGIN === "true") {
  providers.push(
    CredentialsProvider({
      name: "Developer Profile",
      credentials: {
        name: { label: "Display Name", type: "text", placeholder: "Ada Lovelace" },
        email: { label: "Email", type: "email", placeholder: "ada@codesync.dev" },
      },
      async authorize(credentials) {
        const name = credentials?.name?.trim() || "Developer";
        const email =
          credentials?.email?.trim().toLowerCase() ||
          `${name.toLowerCase().replace(/[^a-z0-9]/g, "")}@codesync.local`;
        const user = await prisma.user.upsert({
          where: { email },
          update: { name },
          create: { name, email, provider: "credentials" },
        });
        return { id: user.id, name: user.name, email: user.email };
      },
    })
  );
}

export const authOptions: NextAuthOptions = {
  providers,
  session: { strategy: "jwt" },
  secret:
    process.env.NEXTAUTH_SECRET ||
    (process.env.NODE_ENV !== "production"
      ? "local-dev-secret-codesync-dsa-sandbox-2026"
      : undefined),
  callbacks: {
    async signIn({ user, account }) {
      if (user.email && account?.provider && account.provider !== "credentials") {
        await prisma.user.upsert({
          where: { email: user.email },
          update: { name: user.name || "User", image: user.image },
          create: {
            name: user.name || "User",
            email: user.email,
            image: user.image,
            provider: account.provider,
          },
        });
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user?.id) {
        token.userId = user.id;
      }
      if (user?.email && !token.dbUserId) {
        const dbUser = await prisma.user.findUnique({
          where: { email: user.email },
          select: { id: true },
        });
        if (dbUser) token.userId = dbUser.id;
        token.dbUserId = true;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.userId) {
        (session.user as { id?: string }).id = String(token.userId);
      }
      return session;
    },
  },
};
