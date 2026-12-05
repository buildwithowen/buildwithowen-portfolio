import { NextResponse } from "next/server";
import { getSession, passwordMatches, previewCookie, proposalPath, signSession, startViewingWindow } from "@/lib/rze-preview";

export const runtime = "nodejs";
export async function POST(request: Request) {
  const url = new URL(request.url);
  if (request.headers.get("origin") !== url.origin) return new Response(null, { status: 403 });
  if (Number(request.headers.get("content-length")) > 2048) return new Response(null, { status: 413 });
  const json = request.headers.get("accept")?.includes("application/json");
  const fail = (expired: boolean) => json
    ? NextResponse.json({ error: expired ? "This sample preview has expired. Please contact Owen." : "The preview is temporarily unavailable. Please try again." }, { status: expired ? 410 : 503, headers: { "Cache-Control": "no-store" } })
    : NextResponse.redirect(new URL(proposalPath, url), { status: 303, headers: { "Cache-Control": "no-store" } });
  try {
    const body = await request.text();
    if (body.length > 2048) return new Response(null, { status: 413 });
    // Public viewers need no password. Preserve owner-only testing without starting the client timer.
    const password = new URLSearchParams(body).get("password");
    const owner = (await getSession())?.role === "owner" || (password !== null && passwordMatches(password, process.env.RZE_PREVIEW_OWNER_PASSWORD_HASH));
    const expiresAt = owner ? Date.now() + 6 * 60 * 60 * 1000 : (await startViewingWindow()).expiresAt;
    if (expiresAt <= Date.now()) return fail(true);
    const response = json ? NextResponse.json({ success: true }) : NextResponse.redirect(new URL(proposalPath, url), 303);
    response.headers.set("Cache-Control", "no-store");
    response.cookies.set(previewCookie, signSession({ role: owner ? "owner" : "viewer", expiresAt }), {
      httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", expires: new Date(expiresAt),
    });
    return response;
  } catch { return fail(false); }
}
