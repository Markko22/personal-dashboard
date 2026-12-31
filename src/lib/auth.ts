import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const COOKIE = "dashboard_session";
const MAX_AGE = 60 * 60 * 24 * 180;

function getPassword(): string | null {
  return process.env.ADMIN_PASSWORD || process.env.PRIVATE_PAGE_TOKEN || null;
}

/** The cookie holds a signature, never the password. Changing the password signs everyone out. */
function sessionValue(password: string): string {
  return createHmac("sha256", password).update("personal-dashboard-session-v1").digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const key = "compare";
  const hash = (value: string) => createHmac("sha256", key).update(value).digest();
  return timingSafeEqual(hash(a), hash(b));
}

export function isLoginConfigured(): boolean {
  return getPassword() !== null;
}

export function isAdmin(): boolean {
  const password = getPassword();
  const cookie = cookies().get(COOKIE)?.value;
  return Boolean(password && cookie && safeEqual(cookie, sessionValue(password)));
}

/** Only callable from a server action or route handler. */
export function signIn(input: string): boolean {
  const password = getPassword();
  if (!password || !safeEqual(input, password)) return false;
  cookies().set(COOKIE, sessionValue(password), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
  return true;
}

export function signOut(): void {
  cookies().delete(COOKIE);
}
