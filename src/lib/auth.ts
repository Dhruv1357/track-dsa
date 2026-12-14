import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const SESSION_COOKIE = "trackdsa_session";
export type AppSession = { role: "user" | "admin"; sub: string; email?: string; exp: number };

function signature(payload: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("Set SESSION_SECRET to a random value of at least 32 characters.");
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

function safeEqual(first: string, second: string) {
  const a = Buffer.from(first);
  const b = Buffer.from(second);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function issueSession(data: Omit<AppSession, "exp">, maxAgeSeconds = 60 * 60 * 24 * 7) {
  const payload = Buffer.from(JSON.stringify({ ...data, exp: Math.floor(Date.now() / 1000) + maxAgeSeconds })).toString("base64url");
  return `${payload}.${signature(payload)}`;
}

export function verifySession(token?: string): AppSession | null {
  if (!token) return null;
  const [payload, provided, ...extra] = token.split(".");
  if (!payload || !provided || extra.length) return null;
  let expected: string;
  try { expected = signature(payload); } catch { return null; }
  if (!safeEqual(provided, expected)) return null;
  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as AppSession;
    if (!session.sub || !["admin", "user"].includes(session.role) || session.exp <= Date.now() / 1000) return null;
    return session;
  } catch { return null; }
}

export async function getSession() {
  const store = await cookies();
  return verifySession(store.get(SESSION_COOKIE)?.value);
}

export function setSessionCookie(response: NextResponse, session: Omit<AppSession, "exp">) {
  response.cookies.set(SESSION_COOKIE, issueSession(session), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE, "", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });
  return response;
}

export function constantTimeStringCheck(value: string, expected: string) {
  return safeEqual(value, expected);
}
