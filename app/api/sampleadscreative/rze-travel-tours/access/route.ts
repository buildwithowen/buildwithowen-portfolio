import { NextResponse } from "next/server";
import { passwordMatches, previewCookie, proposalPath, signSession, startViewingWindow } from "@/lib/rze-preview";

export const runtime = "nodejs";
export async function POST(request: Request) {
  const url = new URL(request.url);
  if (request.headers.get("origin") !== url.origin) return new Response(null, { status: 403 });
  if (Number(request.headers.get("content-length")) > 2048) return new Response(null, { status: 413 });
  const fail = (reason: string) => NextResponse.redirect(new URL(`${proposalPath}?access=${reason}`, url), { status: 303, headers: { "Cache-Control": "no-store" } });
  try {
    const body = await request.text();
    if (body.length > 2048) return new Response(null, { status: 413 });
    const password = new URLSearchParams(body).get("password") ?? "";
    const owner = passwordMatches(password, process.env.RZE_PREVIEW_OWNER_PASSWORD_HASH);
    if (!owner && !passwordMatches(password, process.env.RZE_PREVIEW_PASSWORD_HASH)) {
      await new Promise(resolve => setTimeout(resolve, 700));
      return fail("invalid");
    }
    const expiresAt = owner ? Date.now() + 6 * 60 * 60 * 1000 : (await startViewingWindow()).expiresAt;
    if (expiresAt <= Date.now()) return fail("expired");
    const response = NextResponse.redirect(new URL(proposalPath, url), 303);
    response.headers.set("Cache-Control", "no-store");
    response.cookies.set(previewCookie, signSession({ role: owner ? "owner" : "viewer", expiresAt }), {
      httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", expires: new Date(expiresAt),
    });
    return response;
  } catch {
    return fail("unavailable");
  }
}
