import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { get, put, del } from "@vercel/blob";

export const proposalPath = "/sampleadscreative/rze-travel-tours";
export const previewCookie = "owen-rze-preview";
export const videoPath = "client-previews/rze-travel-tours/video.mp4";
const windowPath = "client-previews/rze-travel-tours/first-view.json";
export const viewingPeriod = 72 * 60 * 60 * 1000;
type Session = { role: "viewer" | "owner"; expiresAt: number };
type ViewingWindow = { startedAt: number; expiresAt: number };

export function passwordMatches(password: string, encoded: string | undefined) {
  if (!encoded || password.length > 256) return false;
  const [salt, expected] = encoded.split(":");
  if (!salt || !expected) return false;
  const actual = scryptSync(password, salt, 64);
  const hash = Buffer.from(expected, "hex");
  return hash.length === actual.length && timingSafeEqual(hash, actual);
}
export function signSession(session: Session) {
  const key = process.env.RZE_PREVIEW_SESSION_SECRET;
  if (!key) throw new Error("Preview session configuration unavailable");
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  return `${payload}.${createHmac("sha256", key).update(payload).digest("base64url")}`;
}
export function verifySession(token: string | undefined): Session | null {
  const key = process.env.RZE_PREVIEW_SESSION_SECRET;
  if (!token || token.length > 2048 || !key) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  const expected = createHmac("sha256", key).update(payload).digest();
  const actual = Buffer.from(signature, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if ((data.role !== "viewer" && data.role !== "owner") || !Number.isSafeInteger(data.expiresAt) || data.expiresAt <= Date.now()) return null;
    return data;
  } catch { return null; }
}
export async function getSession() {
  return verifySession((await cookies()).get(previewCookie)?.value);
}
export async function readViewingWindow(): Promise<ViewingWindow | null> {
  const result = await get(windowPath, { access: "private", useCache: false });
  if (!result) return null;
  if (result.statusCode !== 200) throw new Error("Preview window unavailable");
  const data = await new Response(result.stream).json();
  if (!Number.isSafeInteger(data.startedAt) || !Number.isSafeInteger(data.expiresAt) || data.expiresAt - data.startedAt !== viewingPeriod) throw new Error("Invalid preview window");
  return data;
}
export async function startViewingWindow(): Promise<ViewingWindow> {
  const existing = await readViewingWindow();
  if (existing) return existing;
  const startedAt = Date.now();
  const window = { startedAt, expiresAt: startedAt + viewingPeriod };
  try {
    await put(windowPath, JSON.stringify(window), { access: "private", addRandomSuffix: false, allowOverwrite: false, contentType: "application/json" });
    return window;
  } catch (error) {
    // Another simultaneous first login may have created the immutable window.
    const winner = await readViewingWindow();
    if (winner) return winner;
    throw error;
  }
}
export async function canView(session: Session | null) {
  if (!session) return false;
  if (session.role === "owner") return true;
  const window = await readViewingWindow();
  return !!window && window.expiresAt > Date.now();
}
// Playback cookies carry the immutable first-view deadline, so subsequent range
// requests need no extra storage read. Only a new viewer opens/reads the window.
export async function playbackSession(start = true): Promise<Session | null> {
  const current = await getSession();
  if (current) return current;
  if (!start) return null;
  const window = await startViewingWindow();
  return window.expiresAt > Date.now() ? { role: "viewer", expiresAt: window.expiresAt } : null;
}

export async function deleteExpiredVideo() {
  const window = await readViewingWindow();
  if (window && window.expiresAt <= Date.now()) {
    await del(videoPath);
    return true;
  }
  return false;
}
