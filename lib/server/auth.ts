import { ensureDatabase } from "./database";

const COOKIE = "learnspace_session";
const encoder = new TextEncoder();

function toHex(bytes: ArrayBuffer) { return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join(""); }
function randomToken(bytes = 32) { const value = new Uint8Array(bytes); crypto.getRandomValues(value); return [...value].map((b) => b.toString(16).padStart(2, "0")).join(""); }
async function sha256(value: string) { return toHex(await crypto.subtle.digest("SHA-256", encoder.encode(value))); }

export async function hashPassword(password: string, salt = randomToken(16)) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: encoder.encode(salt), iterations: 120_000 }, key, 256);
  return `${salt}:${toHex(bits)}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [salt] = stored.split(":");
  return stored === await hashPassword(password, salt);
}

function cookieValue(request: Request) {
  const header = request.headers.get("cookie") || "";
  return header.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
}

export async function seedDemoUser() {
  const db = await ensureDatabase();
  const found = await db.prepare("SELECT id FROM users WHERE username = ?").bind("demo").first();
  if (!found) {
    await db.prepare("INSERT INTO users (id, username, email, display_name, password_hash) VALUES (?, ?, ?, ?, ?)")
      .bind(crypto.randomUUID(), "demo", "demo@learnspace.local", "Mohit", await hashPassword("demo")).run();
  }
}

export async function createSession(userId: string) {
  const db = await ensureDatabase(); const token = randomToken(); const tokenHash = await sha256(token);
  const expires = new Date(Date.now() + 1000 * 60 * 60 * 24 * 14);
  await db.prepare("INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)")
    .bind(crypto.randomUUID(), userId, tokenHash, expires.toISOString()).run();
  return { token, cookie: `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=1209600` };
}

export async function currentUser(request: Request) {
  const token = cookieValue(request); if (!token) return null;
  const db = await ensureDatabase();
  return db.prepare(`SELECT u.id, u.username, u.email, u.display_name AS displayName
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > ?`).bind(await sha256(token), new Date().toISOString()).first<{ id: string; username: string; email: string; displayName: string }>();
}

export async function deleteSession(request: Request) {
  const token = cookieValue(request); if (token) (await ensureDatabase()).prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(token)).run();
}

export const clearSessionCookie = `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;

